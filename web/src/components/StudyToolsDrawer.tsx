import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calculator,
  PenTool,
  X,
  Delete,
  Trash2,
  Undo2,
  Grid,
  Eraser,
  History,
  RotateCcw,
} from 'lucide-react';

type AngleMode = 'DEG' | 'RAD';

interface CalcHistoryItem {
  id: number;
  expr: string;
  result: string;
  rawValue: number;
  angleMode: AngleMode;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface ScratchStroke {
  points: StrokePoint[];
  color: string;
  size: number;
  isEraser: boolean;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeMath(input: string): Token[] {
  const normalized = input
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt');

  const tokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        if (normalized[i] === '.') {
          if (hasDot) break;
          hasDot = true;
        }
        numStr += normalized[i++];
      }
      // Scientific notation e.g. 6.673e-11 or 3e8
      if (i < normalized.length && (normalized[i] === 'e' || normalized[i] === 'E')) {
        const save = i;
        let expStr = normalized[i++];
        if (i < normalized.length && (normalized[i] === '+' || normalized[i] === '-')) {
          expStr += normalized[i++];
        }
        let digits = '';
        while (i < normalized.length && /[0-9]/.test(normalized[i])) {
          digits += normalized[i++];
        }
        if (digits.length > 0) {
          numStr += expStr + digits;
        } else {
          i = save;
        }
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) {
        ident += normalized[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    throw new Error(`Unexpected char: ${ch}`);
  }

  return tokens;
}

/**
 * Safe recursive-descent mathematical expression evaluator (ZERO eval / Function).
 */
function evaluateSafeMath(rawExpr: string, angleMode: AngleMode, lastAns: number): number {
  const trimmed = rawExpr.trim();
  if (!trimmed) throw new Error('Empty');

  // Auto-close unmatched parentheses for smooth UX
  let openCount = 0;
  for (const c of trimmed) {
    if (c === '(') openCount++;
    else if (c === ')') openCount--;
  }
  const balanced = openCount > 0 ? trimmed + ')'.repeat(openCount) : trimmed;
  const tokens = tokenizeMath(balanced);
  if (tokens.length === 0) throw new Error('Empty');

  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  const snapZero = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);

  const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

  const applyFunc = (fn: string, arg: number): number => {
    switch (fn) {
      case 'sin':
        return snapZero(Math.sin(toRad(arg)));
      case 'cos':
        return snapZero(Math.cos(toRad(arg)));
      case 'tan': {
        const rad = toRad(arg);
        if (Math.abs(Math.cos(rad)) < 1e-12) return Number.NaN;
        return snapZero(Math.tan(rad));
      }
      case 'asin':
        return snapZero(fromRad(Math.asin(arg)));
      case 'acos':
        return snapZero(fromRad(Math.acos(arg)));
      case 'atan':
        return snapZero(fromRad(Math.atan(arg)));
      case 'sqrt':
        return arg < 0 ? Number.NaN : Math.sqrt(arg);
      case 'log':
      case 'log10':
        return arg <= 0 ? Number.NaN : Math.log10(arg);
      case 'ln':
        return arg <= 0 ? Number.NaN : Math.log(arg);
      case 'abs':
        return Math.abs(arg);
      default:
        throw new Error(`Unknown function: ${fn}`);
    }
  };

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseTerm();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const right = parseUnary();
        left = t.value === '*' ? left * right : left / right;
      } else if (t && (t.type === 'lparen' || t.type === 'ident' || t.type === 'num')) {
        // Implicit multiplication: e.g. 2pi, 2(3+4), (2)(3), 2sin(30)
        const right = parseUnary();
        left = left * right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): number {
    const t = peek();
    if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      return t.value === '-' ? -val : val;
    }
    return parsePower();
  }

  function parsePower(): number {
    const base = parsePrimary();
    const t = peek();
    if (t && t.type === 'op' && t.value === '^') {
      consume();
      const exp = parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parsePrimary(): number {
    const t = peek();
    if (!t) throw new Error('Unexpected end of expression');

    if (t.type === 'num') {
      consume();
      return t.value;
    }

    if (t.type === 'lparen') {
      consume();
      const val = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }

    if (t.type === 'ident') {
      consume();
      if (t.value === 'pi') return Math.PI;
      if (t.value === 'ans') return lastAns;
      if (t.value === 'e') return Math.E;

      // Function call: either func(expr) or func unary
      const next = peek();
      if (next && next.type === 'lparen') {
        consume();
        const arg = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== 'rparen') {
          throw new Error('Missing closing parenthesis');
        }
        consume();
        return applyFunc(t.value, arg);
      }
      const arg = parseUnary();
      return applyFunc(t.value, arg);
    }

    throw new Error('Unexpected token');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Trailing tokens');
  }
  return result;
}

function formatCalcResult(val: number): string {
  if (!Number.isFinite(val)) return 'هەڵە';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e9 || abs < 1e-4) {
    const [mantissa, exp] = val.toExponential(6).split('e');
    const cleanMantissa = parseFloat(mantissa).toString();
    const cleanExp = parseInt(exp, 10);
    return `${cleanMantissa} × 10^${cleanExp}`;
  }
  return Number(val.toPrecision(10)).toString();
}

const PHYSICS_CONSTANTS = [
  { label: 'g', sub: '9.81', insert: '9.81', title: 'تاودانی کێشکردنی زەوی (m/s²)' },
  { label: 'G', sub: '6.673e-11', insert: '6.673e-11', title: 'نەگۆڕی کێشکردنی گشتی (N·m²/kg²)' },
  { label: 'μ₀', sub: '4πe-7', insert: '(4*π*1e-7)', title: 'هێڵگۆڕی موگناتیسی بۆشایی (T·m/A)' },
  { label: 'c', sub: '3e8', insert: '3e8', title: 'خێرایی ڕووناکی لە بۆشاییدا (m/s)' },
  { label: 'e', sub: '1.6e-19', insert: '1.6e-19', title: 'بارگەی ئەلیکترۆن و پرۆتۆن (C)' },
];

const PEN_COLORS = [
  { id: 'white', label: 'سپی', hex: '#f8fafc' },
  { id: 'cyan', label: 'شینی ئاسمانی', hex: '#38bdf8' },
  { id: 'gold', label: 'زێڕین', hex: '#fbbf24' },
  { id: 'rose', label: 'پەمەیی', hex: '#fb7185' },
];

export const StudyToolsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'calc' | 'scratch'>('calc');

  // --- Scientific Calculator State ---
  const [expr, setExpr] = useState('');
  const [displayResult, setDisplayResult] = useState('0');
  const [lastAns, setLastAns] = useState(0);
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [history, setHistory] = useState<CalcHistoryItem[]>([]);
  const [justEvaluated, setJustEvaluated] = useState(false);

  // --- Scratchpad State ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<ScratchStroke[]>([]);
  const activeStrokeRef = useRef<ScratchStroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 900
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  const [penColor, setPenColor] = useState('#38bdf8');
  const [penSize, setPenSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Redraw scratchpad strokes cleanly
  const redrawScratchpad = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawOne = (s: ScratchStroke) => {
      if (s.points.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = s.isEraser ? 'destination-out' : 'source-over';
      ctx.strokeStyle = s.isEraser ? 'rgba(0,0,0,1)' : s.color;
      ctx.fillStyle = s.isEraser ? 'rgba(0,0,0,1)' : s.color;
      ctx.lineWidth = s.isEraser ? s.size * 3.2 : s.size;

      if (s.points.length === 1) {
        ctx.beginPath();
        ctx.arc(s.points[0].x, s.points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length - 1; i++) {
          const midX = (s.points[i].x + s.points[i + 1].x) / 2;
          const midY = (s.points[i].y + s.points[i + 1].y) / 2;
          ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, midX, midY);
        }
        const last = s.points[s.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const s of strokesRef.current) drawOne(s);
    if (activeStrokeRef.current) drawOne(activeStrokeRef.current);
  }, []);

  useEffect(() => {
    if (open && activeTab === 'scratch') {
      const raf = requestAnimationFrame(() => redrawScratchpad());
      return () => cancelAnimationFrame(raf);
    }
  }, [open, activeTab, redrawScratchpad]);

  // Live preview evaluation while typing
  const livePreview = React.useMemo(() => {
    if (!expr.trim()) return '';
    try {
      const val = evaluateSafeMath(expr, angleMode, lastAns);
      if (!Number.isFinite(val)) return '';
      return formatCalcResult(val);
    } catch {
      return '';
    }
  }, [expr, angleMode, lastAns]);

  // Calculator handlers
  const appendToken = (token: string, isOperator = false) => {
    setExpr((prev) => {
      if (justEvaluated) {
        setJustEvaluated(false);
        if (isOperator) {
          return `${lastAns}${token}`;
        }
        return token;
      }
      return prev + token;
    });
  };

  const handleEvaluate = () => {
    if (!expr.trim()) return;
    try {
      const val = evaluateSafeMath(expr, angleMode, lastAns);
      const formatted = formatCalcResult(val);
      setDisplayResult(formatted);
      if (Number.isFinite(val)) {
        setLastAns(val);
        setHistory((prev) => [
          {
            id: Date.now() + Math.random(),
            expr,
            result: formatted,
            rawValue: val,
            angleMode,
          },
          ...prev.slice(0, 19),
        ]);
        setJustEvaluated(true);
      }
    } catch {
      setDisplayResult('هەڵەی دەربڕین');
    }
  };

  const handleQuickUnary = (kind: 'sq' | 'inv' | 'neg') => {
    const source = expr.trim() || String(lastAns);
    if (!source) return;
    if (kind === 'sq') {
      setExpr(`(${source})^2`);
      setJustEvaluated(false);
    } else if (kind === 'inv') {
      setExpr(`1/(${source})`);
      setJustEvaluated(false);
    } else if (kind === 'neg') {
      setExpr(source.startsWith('-(') && source.endsWith(')') ? source.slice(2, -1) : `-(${source})`);
      setJustEvaluated(false);
    }
  };

  const handleClear = () => {
    setExpr('');
    setDisplayResult('0');
    setJustEvaluated(false);
  };

  const handleBackspace = () => {
    setJustEvaluated(false);
    setExpr((prev) => prev.slice(0, -1));
  };

  // Scratchpad pointer handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback if pointer capture is unavailable
    }
    const pt = getCanvasPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color: penColor,
      size: penSize,
      isEraser,
    };
    redrawScratchpad();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);
    activeStrokeRef.current.points.push(pt);
    redrawScratchpad();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawScratchpad();
  };

  const handleUndoStroke = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawScratchpad();
  };

  const handleClearScratch = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawScratchpad();
  };

  if (!open) return null;

  const keyBtnBase: React.CSSProperties = {
    padding: '9px 4px',
    borderRadius: 10,
    fontSize: 13.5,
    fontWeight: 700,
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.12s ease',
    userSelect: 'none',
  };

  const fnBtnStyle: React.CSSProperties = {
    ...keyBtnBase,
    background: 'rgba(56, 189, 248, 0.11)',
    border: '1px solid rgba(56, 189, 248, 0.28)',
    color: 'var(--accent)',
    fontSize: 12.5,
  };

  const opBtnStyle: React.CSSProperties = {
    ...keyBtnBase,
    background: 'rgba(129, 140, 248, 0.16)',
    border: '1px solid rgba(129, 140, 248, 0.35)',
    color: 'var(--accent-2)',
    fontSize: 15,
  };

  return (
    <div
      className="no-print"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 140,
        display: 'flex',
        justifyContent: 'flex-end',
        pointerEvents: 'auto',
      }}
    >
      {/* Translucent Backdrop */}
      <div
        className="study-tools-backdrop"
        onClick={onClose}
        style={{ zIndex: 141 }}
      />

      {/* Slide-over Floating Drawer on Left Side in RTL */}
      <aside
        className="study-tools-drawer"
        role="dialog"
        aria-label="ئامرازە خێراکانی خوێندن"
        style={
          isMobileViewport
            ? {
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                width: '100vw',
                maxWidth: '100vw',
                border: 'none',
                borderRadius: 0,
                zIndex: 142,
                direction: 'rtl',
              }
            : {
                top: 12,
                bottom: 12,
                left: 12,
                width: 448,
                maxWidth: 'calc(100vw - 24px)',
                border: '1px solid var(--border-strong)',
                borderRadius: 20,
                zIndex: 142,
                direction: 'rtl',
              }
        }
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            borderBottom: '1px solid var(--border)',
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.13), rgba(129, 140, 248, 0.1))',
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, margin: 0 }}>ئامرازە خێراکانی خوێندن</h2>
            <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', margin: 0 }}>
              ژمێرەری زانستی فیزیایی و تەختەی شیکارکردنی خێرا (Ctrl+T)
            </p>
          </div>
          <button
            className="btn btn-ghost"
            onClick={onClose}
            style={{ padding: 7, borderRadius: 10 }}
            title="داخستن (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div style={{ padding: '10px 14px 0' }}>
          <div className="tabs-bar" style={{ marginBottom: 10, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button
              className={`tab-btn ${activeTab === 'calc' ? 'active' : ''}`}
              onClick={() => setActiveTab('calc')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              <Calculator size={15} />
              ژمێرەری زانستی
            </button>
            <button
              className={`tab-btn ${activeTab === 'scratch' ? 'active' : ''}`}
              onClick={() => setActiveTab('scratch')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              <PenTool size={15} />
              تەختەی شیکارکردن
            </button>
          </div>
        </div>

        {/* TAB 1: Scientific Calculator */}
        {activeTab === 'calc' && (
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '4px 14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {/* Display Box */}
            <div
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-strong)',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className={`pill ${angleMode === 'DEG' ? 'pill-gold' : ''}`}
                    onClick={() => setAngleMode('DEG')}
                    style={{ cursor: 'pointer', border: angleMode === 'DEG' ? '1px solid var(--accent-gold)' : '1px solid transparent' }}
                  >
                    DEG (پلە)
                  </button>
                  <button
                    className={`pill ${angleMode === 'RAD' ? 'pill-blue' : ''}`}
                    onClick={() => setAngleMode('RAD')}
                    style={{ cursor: 'pointer', border: angleMode === 'RAD' ? '1px solid var(--accent)' : '1px solid transparent' }}
                  >
                    RAD (ڕادیەن)
                  </button>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }} dir="ltr">
                  ANS = {formatCalcResult(lastAns)}
                </span>
              </div>

              <input
                dir="ltr"
                type="text"
                value={expr}
                onChange={(e) => {
                  setJustEvaluated(false);
                  setExpr(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleEvaluate();
                  }
                }}
                placeholder="بۆ نموونە: 2*π*sqrt(0.5/9.81)"
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 15,
                  color: 'var(--text-secondary)',
                  fontFamily: 'Consolas, monospace',
                  textAlign: 'left',
                }}
              />

              <div
                dir="ltr"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  borderTop: '1px dashed var(--border)',
                  paddingTop: 6,
                }}
              >
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {livePreview && !justEvaluated ? `≈ ${livePreview}` : 'ئەنجام'}
                </span>
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: displayResult.includes('هەڵە') ? 'var(--accent-rose)' : 'var(--accent-emerald)',
                    fontFamily: 'Consolas, monospace',
                    wordBreak: 'break-all',
                  }}
                >
                  {displayResult}
                </span>
              </div>
            </div>

            {/* Physics Quick-Constants Bar */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5 }}>
                نەگۆڕە فیزیاییە خێراکان (کرتە بکە بۆ دانان):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }} dir="ltr">
                {PHYSICS_CONSTANTS.map((c) => (
                  <button
                    key={c.label}
                    title={c.title}
                    onClick={() => appendToken(c.insert)}
                    style={{
                      padding: '6px 3px',
                      borderRadius: 10,
                      background: 'rgba(251, 191, 36, 0.13)',
                      border: '1px solid rgba(251, 191, 36, 0.34)',
                      color: 'var(--accent-gold)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      lineHeight: 1.25,
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>{c.label}</strong>
                    <span style={{ fontSize: 9.5, opacity: 0.85 }}>{c.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Scientific Functions Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }} dir="ltr">
              <button style={fnBtnStyle} onClick={() => appendToken('sin(')}>sin</button>
              <button style={fnBtnStyle} onClick={() => appendToken('cos(')}>cos</button>
              <button style={fnBtnStyle} onClick={() => appendToken('tan(')}>tan</button>
              <button style={fnBtnStyle} onClick={() => appendToken('asin(')}>asin</button>
              <button style={fnBtnStyle} onClick={() => appendToken('acos(')}>acos</button>
              <button style={fnBtnStyle} onClick={() => appendToken('atan(')}>atan</button>

              <button style={fnBtnStyle} onClick={() => appendToken('sqrt(')}>√</button>
              <button style={fnBtnStyle} onClick={() => handleQuickUnary('sq')}>x²</button>
              <button style={fnBtnStyle} onClick={() => appendToken('^', true)}>xʸ</button>
              <button style={fnBtnStyle} onClick={() => appendToken('log(')}>log₁₀</button>
              <button style={fnBtnStyle} onClick={() => handleQuickUnary('inv')}>1/x</button>
              <button style={fnBtnStyle} onClick={() => appendToken('π')}>π</button>
            </div>

            {/* Main Keypad Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }} dir="ltr">
              <button style={keyBtnBase} onClick={() => appendToken('(')}>(</button>
              <button style={keyBtnBase} onClick={() => appendToken(')')}>)</button>
              <button
                style={{ ...keyBtnBase, color: 'var(--accent-rose)', background: 'rgba(251,113,133,0.14)', borderColor: 'rgba(251,113,133,0.35)' }}
                onClick={handleClear}
              >
                C
              </button>
              <button
                style={{ ...keyBtnBase, color: 'var(--accent-gold)', background: 'rgba(251,191,36,0.12)' }}
                onClick={handleBackspace}
                title="سڕینەوەی دوا پیت"
              >
                <Delete size={16} />
              </button>

              <button style={keyBtnBase} onClick={() => appendToken('7')}>7</button>
              <button style={keyBtnBase} onClick={() => appendToken('8')}>8</button>
              <button style={keyBtnBase} onClick={() => appendToken('9')}>9</button>
              <button style={opBtnStyle} onClick={() => appendToken('/', true)}>÷</button>

              <button style={keyBtnBase} onClick={() => appendToken('4')}>4</button>
              <button style={keyBtnBase} onClick={() => appendToken('5')}>5</button>
              <button style={keyBtnBase} onClick={() => appendToken('6')}>6</button>
              <button style={opBtnStyle} onClick={() => appendToken('*', true)}>×</button>

              <button style={keyBtnBase} onClick={() => appendToken('1')}>1</button>
              <button style={keyBtnBase} onClick={() => appendToken('2')}>2</button>
              <button style={keyBtnBase} onClick={() => appendToken('3')}>3</button>
              <button style={opBtnStyle} onClick={() => appendToken('-', true)}>−</button>

              <button style={keyBtnBase} onClick={() => appendToken('0')}>0</button>
              <button style={keyBtnBase} onClick={() => appendToken('.')}>.</button>
              <button style={fnBtnStyle} onClick={() => appendToken('*10^', true)}>×10ˣ</button>
              <button style={opBtnStyle} onClick={() => appendToken('+', true)}>+</button>

              <button style={keyBtnBase} onClick={() => handleQuickUnary('neg')}>±</button>
              <button style={keyBtnBase} onClick={() => appendToken('ANS')}>ANS</button>
              <button
                onClick={handleEvaluate}
                style={{
                  ...keyBtnBase,
                  gridColumn: 'span 2',
                  background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 17,
                  boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)',
                }}
              >
                = حیسابکردن
              </button>
            </div>

            {/* Calculation History List */}
            <div
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  <History size={14} /> مێژووی ژمێرکاری ({history.length})
                </span>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    style={{ fontSize: 11.5, color: 'var(--accent-rose)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <Trash2 size={12} /> پاککردنەوە
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
                  هێشتا هیچ ژمێرکارییەک تۆمار نەکراوە — لەسەرەوە یاسایەک حیساب بکە.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 155, overflowY: 'auto' }}>
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setExpr(item.expr);
                        setDisplayResult(item.result);
                        setJustEvaluated(false);
                      }}
                      title="کرتە بکە بۆ گەڕاندنەوەی ئەم دەربڕینە"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 9px',
                        borderRadius: 8,
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        textAlign: 'left',
                      }}
                      dir="ltr"
                    >
                      <span
                        style={{
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          fontFamily: 'Consolas, monospace',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.expr}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: 'var(--accent-emerald)',
                          fontFamily: 'Consolas, monospace',
                          flexShrink: 0,
                        }}
                      >
                        = {item.result}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Interactive Drawing Scratchpad */}
        {activeTab === 'scratch' && (
          <div
            style={{
              flex: 1,
              padding: '4px 14px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflow: 'hidden',
            }}
          >
            {/* Pen Colors + Eraser + Grid Toolbar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              {/* 4 Pen Colors */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                {PEN_COLORS.map((c) => {
                  const selected = !isEraser && penColor === c.hex;
                  return (
                    <button
                      key={c.id}
                      title={c.label}
                      onClick={() => {
                        setIsEraser(false);
                        setPenColor(c.hex);
                      }}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: c.hex,
                        border: selected ? '3px solid #0ea5e9' : '2px solid rgba(148,163,184,0.45)',
                        boxShadow: selected ? '0 0 0 3px rgba(56,189,248,0.35)' : 'none',
                        transform: selected ? 'scale(1.12)' : 'scale(1)',
                        transition: 'all 0.14s ease',
                      }}
                    />
                  );
                })}
              </div>

              {/* Eraser & Grid Toggles */}
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn ${isEraser ? 'btn-rose' : 'btn-ghost'}`}
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => setIsEraser((v) => !v)}
                >
                  <Eraser size={14} /> سڕەرەوە
                </button>
                <button
                  className={`btn ${showGrid ? 'btn-emerald' : 'btn-ghost'}`}
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => setShowGrid((v) => !v)}
                >
                  <Grid size={14} /> تۆڕی چوارگۆشە
                </button>
              </div>
            </div>

            {/* Pen Size + Undo + Clear */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '6px 10px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                fontSize: 12.5,
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                <span>ئەستووری: <b>{penSize}px</b></span>
                <input
                  type="range"
                  min={2}
                  max={18}
                  step={1}
                  value={penSize}
                  onChange={(e) => setPenSize(+e.target.value)}
                  style={{ flex: 1 }}
                />
                <span
                  style={{
                    width: Math.max(8, penSize),
                    height: Math.max(8, penSize),
                    borderRadius: '50%',
                    background: isEraser ? '#94a3b8' : penColor,
                    border: '1px solid rgba(255,255,255,0.4)',
                    flexShrink: 0,
                  }}
                />
              </label>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={handleUndoStroke}
                  disabled={strokeCount === 0}
                  title="گەڕانەوەی دوا هێڵ"
                >
                  <Undo2 size={14} /> گەڕانەوە
                </button>
                <button
                  className="btn btn-rose"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={handleClearScratch}
                  title="پاککردنەوەی تەختەکە"
                >
                  <RotateCcw size={14} /> پاککردنەوە
                </button>
              </div>
            </div>

            {/* Interactive Canvas Area (Grid CSS background beneath transparent canvas so eraser preserves grid!) */}
            <div
              dir="ltr"
              style={{
                position: 'relative',
                flex: 1,
                minHeight: 340,
                borderRadius: 14,
                border: '1px solid rgba(56, 189, 248, 0.32)',
                backgroundColor: '#091120',
                backgroundImage: showGrid
                  ? 'linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)'
                  : 'none',
                backgroundSize: '24px 24px',
                overflow: 'hidden',
              }}
            >
              <canvas
                className="scratchpad-canvas"
                dir="ltr"
                ref={canvasRef}
                width={420}
                height={520}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  touchAction: 'none',
                  cursor: isEraser ? 'cell' : 'crosshair',
                }}
              />
              {strokeCount === 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'rgba(148,163,184,0.45)',
                    fontSize: 13.5,
                    direction: 'rtl',
                    textAlign: 'center',
                    padding: 20,
                  }}
                >
                  لێرەدا هەنگاوەکانی شیکار، ئاڕاستەبڕەکان، یان وێنەی هێزەکان بە ماوس یان پەنجە بکێشە...
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
