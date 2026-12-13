import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Sparkles,
  Info,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  PenTool,
  Trash2,
  Undo2,
  Columns2,
  Layers,
  ArrowLeftRight,
  RotateCcw,
} from 'lucide-react';
import { DIAGRAMS_META } from '../data/diagramsMeta';
import { CHAPTERS } from '../data/chapters';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { MathBlock, MathText } from '../components/MathText';
import { playClick, playCorrect, playWrong } from '../utils/soundEngine';
import { ChapterId, DiagramMeta } from '../types';

interface DiagramsPageProps {
  soundEnabled?: boolean;
}

interface AnnotationPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

interface AnnotationStroke {
  color: string;
  width: number;
  points: AnnotationPoint[];
}

const PEN_COLORS: { label: string; hex: string }[] = [
  { label: 'زەرد', hex: '#fbbf24' },
  { label: 'شین', hex: '#38bdf8' },
  { label: 'پەمەیی', hex: '#fb7185' },
  { label: 'سەوز', hex: '#34d399' },
  { label: 'سپی', hex: '#ffffff' },
];

const PEN_WIDTHS: { label: string; size: number }[] = [
  { label: 'باریک', size: 2.5 },
  { label: 'مامناوەند', size: 4.5 },
  { label: 'ئەستوور', size: 7.5 },
];

const COMPARE_PRESETS: { label: string; leftId: string; rightId: string }[] = [
  { label: 'بەشی ١: پەپکەی خولاوە ↔ تاودانی گشتی', leftId: 'fig1-6', rightId: 'fig1-10' },
  { label: 'بەشی ٣: شەپۆلی پانەکی ↔ شەپۆلی وەستاو', leftId: 'fig3-11', rightId: 'fig3-19' },
  { label: 'بەشی ٥: بواری دەستی ڕاست ↔ هێزی موگناتیسی', leftId: 'fig5-3', rightId: 'fig5-forces' },
  { label: 'بەشی ٦: دینەمۆی AC/DC ↔ ئاڕاستەدارە ڕەوگەییەکان', leftId: 'fig6-gen', rightId: 'fig6-phasors' },
  { label: 'بەشی ٧: دوو درزی یۆنگ ↔ درزەکی لادان', leftId: 'fig7-2', rightId: 'fig7-13' },
];

interface AnnotatableStageProps {
  diagram: DiagramMeta;
  hideLabels: boolean;
  zoom: number;
  annotateMode: boolean;
  penColor: string;
  penWidth: number;
  strokes: AnnotationStroke[];
  onAddStroke: (stroke: AnnotationStroke) => void;
  activeHotspot: string | null;
  onToggleHotspot: (id: string) => void;
  maxViewportHeight?: string;
}

const AnnotatableDiagramStage: React.FC<AnnotatableStageProps> = ({
  diagram,
  hideLabels,
  zoom,
  annotateMode,
  penColor,
  penWidth,
  strokes,
  onAddStroke,
  activeHotspot,
  onToggleHotspot,
  maxViewportHeight = '62vh',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveStrokeRef = useRef<AnnotationStroke | null>(null);
  const isDrawingRef = useRef(false);
  const [canvasRevision, setCanvasRevision] = useState(0);

  const redrawCanvas = useCallback(
    (extraStroke?: AnnotationStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      if (cssW <= 0 || cssH <= 0) return;

      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.direction = 'ltr';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const all = extraStroke ? [...strokes, extraStroke] : strokes;
      const scaleFactor = (cssW / 720) * dpr;

      for (const stroke of all) {
        if (stroke.points.length === 0) continue;
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;
        ctx.lineWidth = Math.max(1.5, stroke.width * scaleFactor);

        if (stroke.points.length === 1) {
          const p = stroke.points[0];
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, ctx.lineWidth * 0.6, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        ctx.beginPath();
        const first = stroke.points[0];
        ctx.moveTo(first.x * canvas.width, first.y * canvas.height);
        for (let i = 1; i < stroke.points.length; i++) {
          const prev = stroke.points[i - 1];
          const curr = stroke.points[i];
          const midX = ((prev.x + curr.x) * 0.5) * canvas.width;
          const midY = ((prev.y + curr.y) * 0.5) * canvas.height;
          ctx.quadraticCurveTo(prev.x * canvas.width, prev.y * canvas.height, midX, midY);
        }
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(last.x * canvas.width, last.y * canvas.height);
        ctx.stroke();
      }
      ctx.restore();
    },
    [strokes]
  );

  useEffect(() => {
    redrawCanvas(liveStrokeRef.current);
  }, [redrawCanvas, zoom, diagram.id, canvasRevision]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setCanvasRevision((r) => r + 1);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): AnnotationPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotateMode) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe ignore if pointer capture unavailable
    }
    isDrawingRef.current = true;
    liveStrokeRef.current = {
      color: penColor,
      width: penWidth,
      points: [pt],
    };
    redrawCanvas(liveStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotateMode || !isDrawingRef.current || !liveStrokeRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    const pts = liveStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.0025) return;
    pts.push(pt);
    redrawCanvas(liveStrokeRef.current);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !liveStrokeRef.current) return;
    isDrawingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    const completed = liveStrokeRef.current;
    liveStrokeRef.current = null;
    if (completed.points.length > 0) {
      onAddStroke(completed);
    }
  };

  return (
    <div
      dir="ltr"
      style={{
        overflow: 'auto',
        maxHeight: maxViewportHeight,
        borderRadius: 16,
        border: annotateMode
          ? '1.5px solid var(--accent-gold)'
          : '1px solid rgba(56, 189, 248, 0.25)',
        background: '#0c1528',
        position: 'relative',
      }}
    >
      <div
        className="diagram-canvas-wrap"
        style={{
          width: `${zoom}%`,
          margin: zoom <= 100 ? '0 auto' : undefined,
          border: 'none',
          borderRadius: 0,
          transition: 'width 0.16s ease',
        }}
      >
        <DiagramArt id={diagram.id} hideLabels={hideLabels} />

        {!hideLabels &&
          diagram.hotspots.map((hs, idx) => (
            <button
              key={hs.id}
              type="button"
              className={`hotspot-dot ${activeHotspot === hs.id ? 'active' : ''}`}
              style={{
                left: `${hs.x}%`,
                top: `${hs.y}%`,
                pointerEvents: annotateMode ? 'none' : 'auto',
                opacity: annotateMode ? 0.45 : 1,
              }}
              onClick={() => onToggleHotspot(hs.id)}
              title={hs.label}
            >
              {idx + 1}
            </button>
          ))}

        <canvas
          ref={canvasRef}
          className="annotate-canvas"
          dir="ltr"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerLeave={finishStroke}
          onPointerCancel={finishStroke}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 8,
            pointerEvents: annotateMode ? 'auto' : 'none',
            cursor: annotateMode ? 'crosshair' : 'default',
            touchAction: annotateMode ? 'none' : 'auto',
          }}
        />
      </div>
    </div>
  );
};

export const DiagramsPage: React.FC<DiagramsPageProps> = ({ soundEnabled = true }) => {
  const [viewMode, setViewMode] = useState<'studio' | 'compare'>('studio');
  const [filterCh, setFilterCh] = useState<ChapterId | 0>(0);
  const filtered = useMemo(
    () => (filterCh === 0 ? DIAGRAMS_META : DIAGRAMS_META.filter((d) => d.chapterId === filterCh)),
    [filterCh]
  );

  const [selectedId, setSelectedId] = useState<string>(DIAGRAMS_META[0].id);
  const [hideLabels, setHideLabels] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // Zoom & Lightbox State
  const [zoom, setZoom] = useState<number>(100);
  const [lightboxDiagramId, setLightboxDiagramId] = useState<string | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(110);
  const [lightboxHotspot, setLightboxHotspot] = useState<string | null>(null);

  // Draw / Annotate Overlay State (preserved per diagram ID)
  const [annotateMode, setAnnotateMode] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0].hex);
  const [penWidth, setPenWidth] = useState<number>(PEN_WIDTHS[1].size);
  const [annotationsByDiagram, setAnnotationsByDiagram] = useState<
    Record<string, AnnotationStroke[]>
  >({});

  // Side-by-Side Compare State
  const [compareLeftId, setCompareLeftId] = useState<string>('fig5-3');
  const [compareRightId, setCompareRightId] = useState<string>('fig5-forces');
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(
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

  const activeDiagram = filtered.find((d) => d.id === selectedId) || filtered[0];
  const lightboxDiagram = useMemo(
    () => (lightboxDiagramId ? DIAGRAMS_META.find((d) => d.id === lightboxDiagramId) || null : null),
    [lightboxDiagramId]
  );

  const compareLeft = useMemo(
    () => DIAGRAMS_META.find((d) => d.id === compareLeftId) || DIAGRAMS_META[0],
    [compareLeftId]
  );
  const compareRight = useMemo(
    () => DIAGRAMS_META.find((d) => d.id === compareRightId) || DIAGRAMS_META[1],
    [compareRightId]
  );

  const currentStrokes = annotationsByDiagram[activeDiagram.id] || [];

  const handleAddStroke = useCallback((diagramId: string, stroke: AnnotationStroke) => {
    setAnnotationsByDiagram((prev) => ({
      ...prev,
      [diagramId]: [...(prev[diagramId] || []), stroke],
    }));
  }, []);

  const handleUndoStroke = useCallback(
    (diagramId: string) => {
      playClick(soundEnabled);
      setAnnotationsByDiagram((prev) => {
        const list = prev[diagramId] || [];
        if (list.length === 0) return prev;
        return { ...prev, [diagramId]: list.slice(0, -1) };
      });
    },
    [soundEnabled]
  );

  const handleClearStrokes = useCallback(
    (diagramId: string) => {
      playClick(soundEnabled);
      setAnnotationsByDiagram((prev) => ({
        ...prev,
        [diagramId]: [],
      }));
    },
    [soundEnabled]
  );

  const selectDiagram = (id: string) => {
    playClick(soundEnabled);
    setSelectedId(id);
    setActiveHotspot(null);
    setQuizChoice(null);
  };

  const handleQuizPick = (idx: number) => {
    setQuizChoice(idx);
    if (idx === activeDiagram.quizQuestion.correctIndex) {
      playCorrect(soundEnabled);
    } else {
      playWrong(soundEnabled);
    }
  };

  const openLightbox = (diagramId: string) => {
    playClick(soundEnabled);
    setLightboxDiagramId(diagramId);
    setLightboxZoom(115);
    setLightboxHotspot(null);
  };

  useEffect(() => {
    if (!lightboxDiagramId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxDiagramId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxDiagramId]);

  const renderAnnotateToolbar = (diagramId: string, strokesCount: number) => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        padding: '9px 12px',
        marginTop: 10,
        borderRadius: 12,
        background: 'var(--bg-input)',
        border: '1px solid rgba(251, 191, 36, 0.38)',
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: 5 }}>
        <PenTool size={14} /> قەڵەمی دیاریکردن:
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {PEN_COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            title={c.label}
            onClick={() => {
              playClick(soundEnabled);
              setPenColor(c.hex);
            }}
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: c.hex,
              border: penColor === c.hex ? '2.5px solid #0ea5e9' : '1.5px solid rgba(148,163,184,0.45)',
              boxShadow: penColor === c.hex ? '0 0 0 2px rgba(56,189,248,0.45)' : 'none',
            }}
          />
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {PEN_WIDTHS.map((w) => (
          <button
            key={w.label}
            type="button"
            className={`btn ${penWidth === w.size ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '4px 9px', fontSize: 11.5 }}
            onClick={() => {
              playClick(soundEnabled);
              setPenWidth(w.size);
            }}
          >
            {w.label}
          </button>
        ))}
      </div>

      <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
        {strokesCount > 0 && (
          <span className="pill pill-gold" style={{ fontSize: 11.5 }}>
            {strokesCount} هێڵ
          </span>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '5px 10px', fontSize: 12 }}
          disabled={strokesCount === 0}
          onClick={() => handleUndoStroke(diagramId)}
        >
          <Undo2 size={14} /> گەڕانەوە
        </button>
        <button
          type="button"
          className="btn btn-rose"
          style={{ padding: '5px 10px', fontSize: 12 }}
          disabled={strokesCount === 0}
          onClick={() => handleClearStrokes(diagramId)}
        >
          <Trash2 size={14} /> سڕینەوە
        </button>
      </div>
    </div>
  );

  const renderDiagramSelect = (value: string, onChange: (id: string) => void, label: string) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '100%' }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>{label}</span>
      <select
        value={value}
        onChange={(e) => {
          playClick(soundEnabled);
          onChange(e.target.value);
        }}
        style={{
          width: '100%',
          padding: '9px 12px',
          borderRadius: 11,
          background: 'var(--bg-input)',
          border: '1px solid var(--border-strong)',
          fontSize: 13.5,
          fontWeight: 600,
          outline: 'none',
        }}
      >
        {CHAPTERS.map((ch) => (
          <optgroup key={ch.id} label={`${ch.numberLabel}: ${ch.title}`}>
            {DIAGRAMS_META.filter((d) => d.chapterId === ch.id).map((d) => (
              <option key={d.id} value={d.id}>
                {d.figureNumber} — {d.title.replace(/\$[^$]+\$/g, '').trim()}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Header & Studio / Compare Switch */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ fontSize: 22 }}>وێنە سەرلەنوێ کێشراوەکانی کتێب (ستۆدیۆی HD)</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
            گەورەکردن (Zoom)، کێشان و دیاریکردنی ئاڕاستەدارەکان، خاڵە چالاکەکان و بەراوردکردنی دوو وێنە لە یەک کاتدا!
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`btn ${viewMode === 'studio' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              playClick(soundEnabled);
              setViewMode('studio');
            }}
          >
            <Layers size={16} /> ستۆدیۆی تاکە وێنە
          </button>
          <button
            type="button"
            className={`btn ${viewMode === 'compare' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              playClick(soundEnabled);
              setViewMode('compare');
            }}
          >
            <Columns2 size={16} /> بەراوردکردنی دوو وێنە
          </button>
          <button
            type="button"
            className={`btn ${hideLabels ? 'btn-gold' : 'btn-secondary'}`}
            onClick={() => {
              playClick(soundEnabled);
              setHideLabels((h) => !h);
            }}
          >
            {hideLabels ? <Eye size={16} /> : <EyeOff size={16} />}
            {hideLabels ? 'نیشاندانی ناونیشانەکان' : 'شێوازی تاقیکردنەوەی وێنە (شاردنەوەی ناوەکان)'}
          </button>
        </div>
      </div>

      {/* ================= SIDE-BY-SIDE COMPARE MODE ================= */}
      {viewMode === 'compare' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 10,
              }}
            >
              <strong style={{ fontSize: 14, color: 'var(--accent)' }}>
                بەراوردە خێرا و گرنگەکانی وزاری (بەشی ١ تا ٧):
              </strong>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: 12.5 }}
                onClick={() => {
                  playClick(soundEnabled);
                  setCompareLeftId(compareRightId);
                  setCompareRightId(compareLeftId);
                }}
              >
                <ArrowLeftRight size={14} /> ئاڵوگۆڕی دوو وێنەکە
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {COMPARE_PRESETS.map((preset) => {
                const isActive =
                  compareLeftId === preset.leftId && compareRightId === preset.rightId;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={`btn ${isActive ? 'btn-gold' : 'btn-ghost'}`}
                    style={{ padding: '6px 11px', fontSize: 12.5 }}
                    onClick={() => {
                      playClick(soundEnabled);
                      setCompareLeftId(preset.leftId);
                      setCompareRightId(preset.rightId);
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="diagram-compare-grid">
            {[
              { diagram: compareLeft, setId: setCompareLeftId, label: 'وێنەی یەکەم (بۆ بەراورد)' },
              { diagram: compareRight, setId: setCompareRightId, label: 'وێنەی دووەم (بۆ بەراورد)' },
            ].map((slot, slotIdx) => (
              <div key={slotIdx} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    {renderDiagramSelect(slot.diagram.id, slot.setId, slot.label)}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '9px 11px' }}
                    title="بینین لە پەنجەرەی تەواودا"
                    onClick={() => openLightbox(slot.diagram.id)}
                  >
                    <Maximize2 size={16} />
                  </button>
                </div>

                <div>
                  <span className="pill pill-gold" style={{ marginLeft: 6 }}>
                    {slot.diagram.figureNumber}
                  </span>
                  <span className="pill pill-blue">
                    بەشی {slot.diagram.chapterId} • کەرتی {slot.diagram.sectionId}
                  </span>
                  <h3 style={{ fontSize: 16.5, marginTop: 6 }}>
                    <MathText text={slot.diagram.title} />
                  </h3>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    <MathText text={slot.diagram.subtitle} />
                  </p>
                </div>

                <div className="diagram-canvas-wrap">
                  <DiagramArt id={slot.diagram.id} hideLabels={hideLabels} />
                </div>

                <div className="callout" style={{ margin: 0, padding: '11px 14px' }}>
                  <strong style={{ fontSize: 13, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <Sparkles size={14} /> فۆکەسی وزاری
                  </strong>
                  <p style={{ fontSize: 13 }}>
                    <MathText text={slot.diagram.wizariFocus} />
                  </p>
                </div>

                <div>
                  <strong style={{ fontSize: 13, color: 'var(--accent-emerald)', display: 'block', marginBottom: 6 }}>
                    خاڵە سەرەکییەکان:
                  </strong>
                  <ul
                    style={{
                      paddingRight: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                      fontSize: 13,
                    }}
                  >
                    {slot.diagram.keyTakeaways.map((kt, idx) => (
                      <li key={idx}>
                        <MathText text={kt} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ================= SINGLE HD DIAGRAM STUDIO ================= */
        <>
          {/* Chapter Filter Pills */}
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${filterCh === 0 ? 'active' : ''}`}
              onClick={() => {
                playClick(soundEnabled);
                setFilterCh(0);
              }}
            >
              هەموو وێنەکان ({DIAGRAMS_META.length})
            </button>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={`tab-btn ${filterCh === ch.id ? 'active' : ''}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setFilterCh(ch.id);
                }}
              >
                {ch.numberLabel}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobileViewport ? '1fr' : '290px 1fr',
              gap: isMobileViewport ? 14 : 18,
              alignItems: 'start',
            }}
          >
            {/* Left List of Diagrams */}
            <div
              className="card"
              style={{
                padding: 12,
                maxHeight: isMobileViewport ? '220px' : '76vh',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {filtered.map((d) => {
                  const hasNotes = (annotationsByDiagram[d.id]?.length || 0) > 0;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => selectDiagram(d.id)}
                      className={`nav-btn ${activeDiagram.id === d.id ? 'active' : ''}`}
                      style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 3, padding: '10px 12px' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <span className="pill pill-blue" style={{ fontSize: 11 }}>{d.figureNumber}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {hasNotes && <PenTool size={12} color="#fbbf24" />}
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>بەشی {d.chapterId}</span>
                        </div>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.45 }}>
                        <MathText text={d.title} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Interactive Diagram Stage */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: 12,
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <span className="pill pill-gold" style={{ marginLeft: 8 }}>{activeDiagram.figureNumber}</span>
                    <span className="pill pill-blue">کەرتی {activeDiagram.sectionId}</span>
                    <h2 style={{ fontSize: 19, marginTop: 6 }}>
                      <MathText text={activeDiagram.title} />
                    </h2>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      <MathText text={activeDiagram.subtitle} />
                    </p>
                  </div>

                  {/* Interactive Zoom + Annotate + Fullscreen Controls */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 10px',
                      borderRadius: 12,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '5px 8px' }}
                      title="بچووککردنەوە"
                      disabled={zoom <= 75}
                      onClick={() => {
                        playClick(soundEnabled);
                        setZoom((z) => Math.max(75, z - 25));
                      }}
                    >
                      <ZoomOut size={15} />
                    </button>

                    <input
                      type="range"
                      min={75}
                      max={200}
                      step={5}
                      value={zoom}
                      aria-label="ئاستی گەورەکردنی وێنە"
                      onChange={(e) => setZoom(Number(e.target.value))}
                      style={{ width: 88 }}
                    />

                    <span
                      dir="ltr"
                      className="pill pill-blue"
                      style={{ minWidth: 48, justifyContent: 'center', fontSize: 12 }}
                    >
                      {zoom}%
                    </span>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '5px 8px' }}
                      title="گەورەکردن"
                      disabled={zoom >= 200}
                      onClick={() => {
                        playClick(soundEnabled);
                        setZoom((z) => Math.min(200, z + 25));
                      }}
                    >
                      <ZoomIn size={15} />
                    </button>

                    {zoom !== 100 && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '5px 8px', fontSize: 11.5 }}
                        title="گەڕانەوە بۆ ١٠٠٪"
                        onClick={() => {
                          playClick(soundEnabled);
                          setZoom(100);
                        }}
                      >
                        <RotateCcw size={13} />
                      </button>
                    )}

                    <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

                    <button
                      type="button"
                      className={`btn ${annotateMode ? 'btn-gold' : 'btn-secondary'}`}
                      style={{ padding: '6px 10px', fontSize: 12.5 }}
                      onClick={() => {
                        playClick(soundEnabled);
                        setAnnotateMode((a) => !a);
                      }}
                    >
                      <PenTool size={14} />
                      {annotateMode ? 'کێشان چالاکە' : 'کێشان لەسەر وێنە'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 10px', fontSize: 12.5 }}
                      onClick={() => openLightbox(activeDiagram.id)}
                    >
                      <Maximize2 size={14} /> پەنجەرەی تەواو
                    </button>
                  </div>
                </div>

                {/* Interactive SVG + Transparent Annotation Canvas Stage */}
                <AnnotatableDiagramStage
                  diagram={activeDiagram}
                  hideLabels={hideLabels}
                  zoom={zoom}
                  annotateMode={annotateMode}
                  penColor={penColor}
                  penWidth={penWidth}
                  strokes={currentStrokes}
                  onAddStroke={(s) => handleAddStroke(activeDiagram.id, s)}
                  activeHotspot={activeHotspot}
                  onToggleHotspot={(id) => {
                    playClick(soundEnabled);
                    setActiveHotspot((prev) => (prev === id ? null : id));
                  }}
                />

                {/* Pen Controls Toolbar (visible in Annotate Mode or if strokes exist) */}
                {(annotateMode || currentStrokes.length > 0) &&
                  renderAnnotateToolbar(activeDiagram.id, currentStrokes.length)}

                {annotateMode && (
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--accent-gold)' }}>
                    بە ماوس یان پەنجە بازنە و تیری ئاڕاستەدارەکان و گۆشەکان ڕاستەوخۆ لەسەر وێنەکە دیاری بکە! بۆ کلیککردن لەسەر خاڵە زەردەکان باری کێشان بکوژێنەرەوە.
                  </div>
                )}

                {/* Selected Hotspot Explanation */}
                {activeHotspot ? (
                  (() => {
                    const hs = activeDiagram.hotspots.find((h) => h.id === activeHotspot);
                    if (!hs) return null;
                    return (
                      <div className="callout callout-gold" style={{ marginTop: 14 }}>
                        <strong style={{ color: 'var(--accent-gold)', display: 'block', marginBottom: 4 }}>
                          <MathText text={hs.label} />
                        </strong>
                        <p style={{ fontSize: 14 }}>
                          <MathText text={hs.detail} />
                        </p>
                        {hs.formula && <MathBlock latex={hs.formula} display />}
                      </div>
                    );
                  })()
                ) : (
                  <div
                    style={{
                      marginTop: 12,
                      fontSize: 12.5,
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Info size={15} /> کلیک لەسەر خاڵە ژمارەدارە زەردەکانی ناو وێنەکە بکە بۆ ڕوونکردنەوەی هەر بەشێک.
                  </div>
                )}

                {/* Wizari Focus & Takeaways */}
                <div className="callout" style={{ marginTop: 14 }}>
                  <strong
                    style={{
                      color: 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 4,
                    }}
                  >
                    <Sparkles size={16} /> چۆن پرسیاری وزاری لەسەر ئەم وێنەیە دێتەوە؟
                  </strong>
                  <p style={{ fontSize: 14 }}>
                    <MathText text={activeDiagram.wizariFocus} />
                  </p>
                </div>

                <ul
                  style={{
                    paddingRight: 18,
                    marginTop: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    fontSize: 13.5,
                  }}
                >
                  {activeDiagram.keyTakeaways.map((kt, idx) => (
                    <li key={idx}>
                      <MathText text={kt} />
                    </li>
                  ))}
                </ul>
              </div>

              {/* Mini Diagram Quiz with Sound Feedback */}
              <div className="card" style={{ borderColor: 'rgba(52,211,153,0.35)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h3 style={{ fontSize: 15.5, color: 'var(--accent-emerald)' }}>
                    تاقیکردنەوەی خێرا لەسەر ئەم وێنەیە:
                  </h3>
                  {quizChoice !== null && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => {
                        playClick(soundEnabled);
                        setQuizChoice(null);
                      }}
                    >
                      <RotateCcw size={13} /> دووبارەکردنەوە
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 12 }}>
                  <MathText text={activeDiagram.quizQuestion.prompt} />
                </p>
                <div className="grid-2">
                  {activeDiagram.quizQuestion.options.map((opt, idx) => {
                    const chosen = quizChoice === idx;
                    const isCorrect = idx === activeDiagram.quizQuestion.correctIndex;
                    let bg = 'var(--bg-input)';
                    let border = 'var(--border)';
                    if (quizChoice !== null) {
                      if (isCorrect) {
                        bg = 'rgba(52,211,153,0.18)';
                        border = '#34d399';
                      } else if (chosen) {
                        bg = 'rgba(251,113,133,0.18)';
                        border = '#fb7185';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleQuizPick(idx)}
                        style={{
                          textAlign: 'right',
                          padding: '11px 14px',
                          borderRadius: 12,
                          background: bg,
                          border: `1.5px solid ${border}`,
                          fontSize: 13.5,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        {quizChoice !== null && isCorrect && <CheckCircle2 size={16} color="#34d399" />}
                        {quizChoice !== null && chosen && !isCorrect && <XCircle size={16} color="#fb7185" />}
                        <MathText text={opt} />
                      </button>
                    );
                  })}
                </div>
                {quizChoice !== null && (
                  <div className="callout callout-emerald" style={{ marginTop: 12, fontSize: 13.5 }}>
                    <strong>شیکار: </strong>
                    <MathText text={activeDiagram.quizQuestion.explanation} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= FULLSCREEN LIGHTBOX MODAL ================= */}
      {lightboxDiagram && (
        <div
          className="lightbox-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxDiagramId(null);
          }}
        >
          <div
            className="lightbox-content"
            style={{
              width: 'min(1240px, 96vw)',
              maxHeight: '94vh',
              borderColor: 'rgba(56, 189, 248, 0.4)',
            }}
          >
            {/* Lightbox Header & Controls */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                paddingBottom: 10,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div>
                <span className="pill pill-gold" style={{ marginLeft: 8 }}>{lightboxDiagram.figureNumber}</span>
                <span className="pill pill-blue">بەشی {lightboxDiagram.chapterId} • کەرتی {lightboxDiagram.sectionId}</span>
                <h2 style={{ fontSize: 18, marginTop: 4 }}>
                  <MathText text={lightboxDiagram.title} />
                </h2>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '6px 9px' }}
                  disabled={lightboxZoom <= 75}
                  onClick={() => {
                    playClick(soundEnabled);
                    setLightboxZoom((z) => Math.max(75, z - 25));
                  }}
                >
                  <ZoomOut size={15} />
                </button>
                <input
                  type="range"
                  min={75}
                  max={200}
                  step={5}
                  value={lightboxZoom}
                  onChange={(e) => setLightboxZoom(Number(e.target.value))}
                  style={{ width: 96 }}
                />
                <span dir="ltr" className="pill pill-blue" style={{ minWidth: 48, justifyContent: 'center' }}>
                  {lightboxZoom}%
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '6px 9px' }}
                  disabled={lightboxZoom >= 200}
                  onClick={() => {
                    playClick(soundEnabled);
                    setLightboxZoom((z) => Math.min(200, z + 25));
                  }}
                >
                  <ZoomIn size={15} />
                </button>

                <button
                  type="button"
                  className={`btn ${hideLabels ? 'btn-gold' : 'btn-secondary'}`}
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => {
                    playClick(soundEnabled);
                    setHideLabels((h) => !h);
                  }}
                >
                  {hideLabels ? <Eye size={14} /> : <EyeOff size={14} />}
                  {hideLabels ? 'ناونیشانەکان' : 'شاردنەوە'}
                </button>

                <button
                  type="button"
                  className={`btn ${annotateMode ? 'btn-gold' : 'btn-secondary'}`}
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => {
                    playClick(soundEnabled);
                    setAnnotateMode((a) => !a);
                  }}
                >
                  <PenTool size={14} />
                  {annotateMode ? 'کێشان چالاکە' : 'کێشان'}
                </button>

                <button
                  type="button"
                  className="btn btn-rose"
                  style={{ padding: '6px 11px' }}
                  onClick={() => {
                    playClick(soundEnabled);
                    setLightboxDiagramId(null);
                  }}
                >
                  <X size={16} /> داخستن (Esc)
                </button>
              </div>
            </div>

            <AnnotatableDiagramStage
              diagram={lightboxDiagram}
              hideLabels={hideLabels}
              zoom={lightboxZoom}
              annotateMode={annotateMode}
              penColor={penColor}
              penWidth={penWidth}
              strokes={annotationsByDiagram[lightboxDiagram.id] || []}
              onAddStroke={(s) => handleAddStroke(lightboxDiagram.id, s)}
              activeHotspot={lightboxHotspot}
              onToggleHotspot={(id) => {
                playClick(soundEnabled);
                setLightboxHotspot((prev) => (prev === id ? null : id));
              }}
              maxViewportHeight="68vh"
            />

            {(annotateMode || (annotationsByDiagram[lightboxDiagram.id]?.length || 0) > 0) &&
              renderAnnotateToolbar(
                lightboxDiagram.id,
                annotationsByDiagram[lightboxDiagram.id]?.length || 0
              )}

            {lightboxHotspot &&
              (() => {
                const hs = lightboxDiagram.hotspots.find((h) => h.id === lightboxHotspot);
                if (!hs) return null;
                return (
                  <div className="callout callout-gold" style={{ margin: 0 }}>
                    <strong style={{ color: 'var(--accent-gold)', display: 'block', marginBottom: 3 }}>
                      <MathText text={hs.label} />
                    </strong>
                    <p style={{ fontSize: 13.5 }}>
                      <MathText text={hs.detail} />
                    </p>
                    {hs.formula && <MathBlock latex={hs.formula} display />}
                  </div>
                );
              })()}
          </div>
        </div>
      )}
    </div>
  );
};
