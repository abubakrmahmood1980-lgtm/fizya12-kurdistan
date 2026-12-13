import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 3
) {
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.hypot(dx, dy) < 3) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(ang - 0.4), y2 - 9 * Math.sin(ang - 0.4));
  ctx.lineTo(x2 - 9 * Math.cos(ang + 0.4), y2 - 9 * Math.sin(ang + 0.4));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// 9. Ch5: Lorentz Force Circular Motion
export const SimCh5Lorentz: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [chargeSign, setChargeSign] = useState<1 | -1>(1);
  const [bInto, setBInto] = useState(true);
  const [speed, setSpeed] = useState(3);
  const [bField, setBField] = useState(2);
  const angRef = useRef(0);

  const radiusPx = Math.max(32, Math.min(110, (speed / bField) * 44));
  // +q in B_into moves CCW (+1); flipping charge or B reverses direction
  const dir = chargeSign * (bInto ? 1 : -1);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      angRef.current += dir * (0.018 * speed);
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        const w = c.width, h = c.height;
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);

        // Field symbols
        ctx.fillStyle = 'rgba(148,163,184,0.28)';
        ctx.font = 'bold 18px sans-serif';
        for (let gx = 45; gx < 400; gx += 55) {
          for (let gy = 45; gy < 285; gy += 55) {
            ctx.fillText(bInto ? '×' : '⊙', gx, gy);
          }
        }

        const cx = 210, cy = 155;
        ctx.beginPath();
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56,189,248,0.4)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);

        const px = cx + radiusPx * Math.cos(angRef.current);
        const py = cy - radiusPx * Math.sin(angRef.current);

        // Velocity tangent
        const vx = -dir * Math.sin(angRef.current) * 48;
        const vy = -dir * Math.cos(angRef.current) * 48;
        drawArrow(ctx, px, py, px + vx, py + vy, '#fbbf24', 3.5);

        // Magnetic force towards center
        const fx = ((cx - px) / radiusPx) * 42;
        const fy = ((cy - py) / radiusPx) * 42;
        drawArrow(ctx, px, py, px + fx, py + fy, '#34d399', 3.5);

        // Particle
        ctx.fillStyle = chargeSign > 0 ? '#fb7185' : '#38bdf8';
        ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(chargeSign > 0 ? '+' : '−', px - 5, py + 5);

        // Info panel
        ctx.fillStyle = '#13223d';
        ctx.fillRect(420, 28, 200, 250);
        ctx.strokeStyle = 'rgba(244,114,182,0.4)';
        ctx.strokeRect(420, 28, 200, 250);
        ctx.font = 'bold 14px TajawalLocal, sans-serif';
        ctx.fillStyle = chargeSign > 0 ? '#fb7185' : '#38bdf8';
        ctx.fillText(chargeSign > 0 ? 'پرۆتۆن (+q)' : 'ئەلیکترۆن (−q)', 438, 62);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`بوار B: ${bInto ? 'بۆ ناوەوە (×)' : 'بۆ دەرەوە (⊙)'}`, 438, 96);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`ڕێژەی r = mv/qB: ${(speed / bField).toFixed(2)}`, 438, 134);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`ئاراستە: ${dir > 0 ? 'پێچەوانەی کاتژمێر' : 'لەگەڵ کاتژمێر'}`, 438, 172);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px TajawalLocal';
        ctx.fillText('زەرد = v  |  سەوز = F_m', 438, 232);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [chargeSign, bInto, speed, bField, radiusPx, dir]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={305} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className={`btn ${chargeSign > 0 ? 'btn-rose' : 'btn-primary'}`} onClick={() => setChargeSign((s) => (s > 0 ? -1 : 1))}>
          بارگە: {chargeSign > 0 ? 'پۆزەتیڤ (+)' : 'نێگەتیڤ (−)'}
        </button>
        <button className="btn btn-secondary" onClick={() => setBInto((b) => !b)}>
          ئاراستەی B: {bInto ? 'بۆ ناوەوە (×)' : 'بۆ دەرەوە (⊙)'}
        </button>
        <label>خێرایی v: <b>{speed}</b> <input type="range" min={1} max={5} step={0.5} value={speed} onChange={(e) => setSpeed(+e.target.value)} /></label>
        <label>بواری B: <b>{bField}</b> <input type="range" min={1} max={5} step={0.5} value={bField} onChange={(e) => setBField(+e.target.value)} /></label>
      </div>
    </div>
  );
};

// 10. Ch5: Solenoid Field Visualizer
export const SimCh5Solenoid: React.FC = () => {
  const [current, setCurrent] = useState(5);
  const [turns, setTurns] = useState(12);
  const [ironCore, setIronCore] = useState(false);

  const bVal = 4 * Math.PI * 1e-7 * (turns * 100) * current * (ironCore ? 50 : 1);
  const lineCount = Math.min(9, Math.max(2, Math.round((current * turns) / 15) + (ironCore ? 3 : 0)));

  return (
    <div>
      <svg viewBox="0 0 640 275" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <defs>
          <marker id="solA" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
          </marker>
        </defs>
        {ironCore && (
          <rect x="135" y="102" width="370" height="72" rx="8" fill="#475569" fillOpacity="0.65" stroke="#94a3b8" strokeWidth="2" />
        )}
        {/* Field lines inside */}
        {Array.from({ length: lineCount }).map((_, idx) => {
          const offset = lineCount === 1 ? 0 : ((idx / (lineCount - 1)) - 0.5) * 58;
          return (
            <line
              key={idx}
              x1="70"
              y1={138 + offset}
              x2="570"
              y2={138 + offset}
              stroke={ironCore ? '#34d399' : '#38bdf8'}
              strokeWidth="2.2"
              markerEnd="url(#solA)"
            />
          );
        })}
        {/* Coil windings */}
        {Array.from({ length: turns }).map((_, idx) => {
          const cx = 155 + (idx * 330) / Math.max(1, turns - 1);
          return <ellipse key={idx} cx={cx} cy="138" rx="9" ry="48" fill="none" stroke="#fbbf24" strokeWidth="3.5" />;
        })}
        <text x="85" y="75" fill="#fb7185" fontSize="20" fontWeight="800">S</text>
        <text x="545" y="75" fill="#34d399" fontSize="20" fontWeight="800">N</text>
        <text x="320" y="34" textAnchor="middle" fill="#fbbf24" fontSize="15" fontWeight="800">
          B = μ₀ · (N/ℓ) · I = {(bVal * 1000).toFixed(2)} mT {ironCore ? '(لەگەڵ ناوکی ئاسن!)' : ''}
        </text>
        <text x="320" y="248" textAnchor="middle" fill="#94a3b8" fontSize="13" fontFamily="TajawalLocal">
          سێ ڕێگای بەهێزکردنی بواری لوولپێچ: زیادکردنی تەزوو (I)، زیادکردنی پێچ (n)، و دانانی ناوکی ئاسن!
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <label>تەزوو I: <b>{current} A</b> <input type="range" min={1} max={12} value={current} onChange={(e) => setCurrent(+e.target.value)} /></label>
        <label>پێچەکان N: <b>{turns * 100} /m</b> <input type="range" min={6} max={18} value={turns} onChange={(e) => setTurns(+e.target.value)} /></label>
        <button className={`btn ${ironCore ? 'btn-emerald' : 'btn-ghost'}`} onClick={() => setIronCore((v) => !v)}>
          ناوکی ئاسن: {ironCore ? 'دانراوە ✓' : 'لادراوە'}
        </button>
      </div>
    </div>
  );
};

// 11. Ch6: Faraday & Lenz Interactive Magnet + Coil + Galvanometer + Bulb
export const SimCh6Faraday: React.FC = () => {
  const [magX, setMagX] = useState(430);
  const [nLeft, setNLeft] = useState(true);
  const [autoMove, setAutoMove] = useState(true);
  const prevXRef = useRef(430);
  const [emf, setEmf] = useState(0);
  const tRef = useRef(0);

  useEffect(() => {
    if (!autoMove) return;
    let raf = 0;
    const step = () => {
      tRef.current += 0.045;
      const nx = 340 + 130 * Math.cos(tRef.current);
      const vel = -130 * 0.045 * Math.sin(tRef.current);
      const prox = Math.exp(-Math.pow((nx - 210) / 130, 2));
      setMagX(nx);
      setEmf((nLeft ? 1 : -1) * (-vel) * prox * 0.9);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoMove, nLeft]);

  const handleManual = (nx: number) => {
    setAutoMove(false);
    const vel = nx - prevXRef.current;
    prevXRef.current = nx;
    setMagX(nx);
    setEmf(Math.max(-6, Math.min(6, (nLeft ? 1 : -1) * (-vel) * 0.35)));
  };

  const needleAngle = Math.max(-55, Math.min(55, emf * 11));
  const glow = Math.min(1, Math.abs(emf) / 3.2);
  const movingIn = emf * (nLeft ? 1 : -1) > 0.15;
  const movingOut = emf * (nLeft ? 1 : -1) < -0.15;
  const coilRightPole = !movingIn && !movingOut ? '—' : movingIn ? (nLeft ? 'N' : 'S') : (nLeft ? 'S' : 'N');

  return (
    <div>
      <svg viewBox="0 0 640 300" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        {/* Coil */}
        {[120, 140, 160, 180, 200, 220, 240].map((cx) => (
          <ellipse key={cx} cx={cx} cy="135" rx="9" ry="42" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
        ))}
        {/* Circuit to Galvanometer & Bulb */}
        <path d="M 120 177 L 120 245 L 240 245 L 240 177" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
        {/* Galvanometer */}
        <circle cx="180" cy="245" r="28" fill="#13223d" stroke="#fbbf24" strokeWidth="2.5" />
        <line
          x1="180"
          y1="245"
          x2={180 + 21 * Math.sin((needleAngle * Math.PI) / 180)}
          y2={245 - 21 * Math.cos((needleAngle * Math.PI) / 180)}
          stroke="#fb7185"
          strokeWidth="3"
        />
        <text x="180" y="288" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily="TajawalLocal">گەلڤانۆمیتەر</text>
        {/* Glowing bulb */}
        <circle cx="72" cy="212" r="22" fill={`rgba(251,191,36,${0.12 + glow * 0.85})`} stroke="#fbbf24" strokeWidth="2.5" />
        <text x="72" y="217" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{glow > 0.15 ? '💡' : '○'}</text>

        {/* Induced pole indicator */}
        <text x="262" y="96" fill="#34d399" fontSize="17" fontWeight="800">{coilRightPole}</text>
        {/* Bar magnet */}
        <g transform={`translate(${magX}, 113)`}>
          <rect x="0" y="0" width="65" height="44" fill={nLeft ? '#fb7185' : '#38bdf8'} rx="4" />
          <rect x="65" y="0" width="65" height="44" fill={nLeft ? '#38bdf8' : '#fb7185'} rx="4" />
          <text x="32" y="29" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="800">{nLeft ? 'N' : 'S'}</text>
          <text x="97" y="29" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="800">{nLeft ? 'S' : 'N'}</text>
        </g>

        <text x="320" y="34" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800" fontFamily="TajawalLocal">
          یاسای فارادای و لێنز: تەنها لە کاتی جووڵاندا (ΔΦ/Δt ≠ 0) تەزوو پەیدا دەبێت!
        </text>
        <text x="450" y="245" textAnchor="middle" fill={Math.abs(emf) > 0.2 ? '#34d399' : '#94a3b8'} fontSize="14" fontWeight="700">
          ε = {emf.toFixed(2)} V
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setAutoMove((a) => !a)}>
          {autoMove ? <Pause size={15} /> : <Play size={15} />} {autoMove ? 'وەستانی جووڵەی خۆکار' : 'جووڵەی خۆکار'}
        </button>
        <button className="btn btn-secondary" onClick={() => setNLeft((v) => !v)}>
          هەڵگێڕانەوەی جەمسەر ({nLeft ? 'N - S' : 'S - N'})
        </button>
        <label>جووڵاندنی دەستی موگناتیس: <input type="range" min={210} max={480} value={magX} onChange={(e) => handleManual(+e.target.value)} /></label>
      </div>
    </div>
  );
};

// 12. Ch6: AC Circuit RLC Resonance & Phasor Simulator
export const SimCh6AC: React.FC = () => {
  const [freq, setFreq] = useState(50);
  const [R, setR] = useState(40);
  const [L_mH, setL] = useState(200);
  const [C_uF, setC] = useState(50);

  const L = L_mH * 1e-3;
  const C = C_uF * 1e-6;
  const XL = 2 * Math.PI * freq * L;
  const XC = 1 / (2 * Math.PI * freq * C);
  const Z = Math.sqrt(R * R + (XL - XC) * (XL - XC));
  const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
  const phiDeg = (Math.atan2(XL - XC, R) * 180) / Math.PI;
  const isResonant = Math.abs(freq - f0) < 2.2;
  const I = 100 / Z;

  // Draw V(t) and I(t)
  const vPts: string[] = [];
  const iPts: string[] = [];
  const phiRad = (phiDeg * Math.PI) / 180;
  for (let k = 0; k <= 120; k++) {
    const x = 35 + k * 2.5;
    const th = (k / 120) * Math.PI * 4;
    vPts.push(`${x},${150 - 52 * Math.sin(th + phiRad)}`);
    iPts.push(`${x},${150 - Math.min(52, I * 22) * Math.sin(th)}`);
  }

  return (
    <div>
      <svg viewBox="0 0 640 300" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <rect x="20" y="16" width="325" height="265" rx="12" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.35" />
        <text x="182" y="42" textAnchor="middle" fill="#e2e8f0" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">
          چەماوەی ڤۆڵتیە (سوور) و تەزوو (شین)
        </text>
        <line x1="35" y1="150" x2="335" y2="150" stroke="#475569" strokeDasharray="4 4" />
        <polyline points={vPts.join(' ')} fill="none" stroke="#fb7185" strokeWidth="3" />
        <polyline points={iPts.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="3" />
        <text x="182" y="258" textAnchor="middle" fill={isResonant ? '#34d399' : '#fbbf24'} fontSize="14" fontWeight="800">
          {isResonant ? 'باری زرنگانەوە! X_L = X_C , Z = R , φ = 0° ✓' : `جیاوازی ڕەوگە φ = ${phiDeg.toFixed(1)}°`}
        </text>

        {/* Right: Impedance / Phasor panel */}
        <rect x="360" y="16" width="260" height="265" rx="12" fill="#13223d" stroke={isResonant ? '#34d399' : '#fbbf24'} strokeOpacity="0.45" />
        <text x="490" y="44" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="800" fontFamily="TajawalLocal">ئەنجامەکانی سوڕی RLC</text>
        <text x="380" y="82" fill="#fbbf24" fontSize="14" fontWeight="700">X_L = 2πfL = {XL.toFixed(1)} Ω</text>
        <text x="380" y="112" fill="#a78bfa" fontSize="14" fontWeight="700">X_C = 1/(2πfC) = {XC.toFixed(1)} Ω</text>
        <text x="380" y="142" fill="#38bdf8" fontSize="14" fontWeight="700">Z = √(R²+(X_L−X_C)²) = {Z.toFixed(1)} Ω</text>
        <text x="380" y="172" fill="#34d399" fontSize="14" fontWeight="700">تەزوو I (بۆ 100V) = {I.toFixed(2)} A</text>
        <line x1="378" y1="194" x2="602" y2="194" stroke="#334155" />
        <text x="490" y="224" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="800">لەرەلەری زرنگانەوە f₀ = {f0.toFixed(1)} Hz</text>
        <text x="490" y="254" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">
          {XL > XC ? 'تایبەتمەندی موگنەبارگی (X_L > X_C)' : XC > XL ? 'تایبەتمەندی بارگەگری (X_C > X_L)' : 'زرنگانەوەی تەواو!'}
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 12.5 }}>
        <label>لەرەلەر f: <b>{freq} Hz</b> <input type="range" min={10} max={140} value={freq} onChange={(e) => setFreq(+e.target.value)} /></label>
        <label>بەرگری R: <b>{R} Ω</b> <input type="range" min={10} max={120} step={5} value={R} onChange={(e) => setR(+e.target.value)} /></label>
        <label>موگنەبارگ L: <b>{L_mH} mH</b> <input type="range" min={50} max={400} step={10} value={L_mH} onChange={(e) => setL(+e.target.value)} /></label>
        <label>بارگەگر C: <b>{C_uF} μF</b> <input type="range" min={10} max={120} step={5} value={C_uF} onChange={(e) => setC(+e.target.value)} /></label>
        <button className="btn btn-emerald" onClick={() => setFreq(Math.round(f0))}>
          بیخە سەر زرنگانەوە (f₀ = {f0.toFixed(0)} Hz)
        </button>
      </div>
    </div>
  );
};

// 13. Ch7: Young's Double-Slit Interference (True Spectral Wavelength Colors!)
function wavelengthToHex(nm: number): string {
  if (nm < 440) return '#8b5cf6';
  if (nm < 490) return '#3b82f6';
  if (nm < 510) return '#06b6d4';
  if (nm < 570) return '#22c55e';
  if (nm < 600) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#ef4444';
}

export const SimCh7Young: React.FC = () => {
  const [lambdaNm, setLambdaNm] = useState(632);
  const [dUm, setDUm] = useState(4.0); // micrometers
  const [inWater, setInWater] = useState(false);

  const effLambda = inWater ? lambdaNm / 1.33 : lambdaNm;
  const col = wavelengthToHex(lambdaNm);
  const sinTheta1 = Math.min(0.95, (effLambda * 1e-9) / (dUm * 1e-6));
  const theta1Deg = (Math.asin(sinTheta1) * 180) / Math.PI;
  const spacingPx = Math.max(18, Math.min(95, (effLambda / dUm) * 0.34));

  const curvePts: string[] = [];
  for (let x = 40; x <= 600; x += 3) {
    const dx = x - 320;
    const I = Math.pow(Math.cos((Math.PI * dx) / spacingPx), 2) * Math.exp(-Math.pow(dx / 230, 2));
    curvePts.push(`${x},${245 - I * 95}`);
  }

  return (
    <div>
      <svg viewBox="0 0 640 285" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <text x="320" y="30" textAnchor="middle" fill={col} fontSize="15" fontWeight="800" fontFamily="TajawalLocal">
          تاقیکردنەوەی دوو درزی یۆنگ — λ = {effLambda.toFixed(0)} nm {inWater ? '(لەژێر ئاودا: θ بچووک دەبێتەوە!)' : '(لە هەوادا)'}
        </text>
        {/* Fringe Strip */}
        <rect x="40" y="48" width="560" height="72" rx="8" fill="#050811" stroke="#334155" />
        {Array.from({ length: 140 }).map((_, i) => {
          const x = 40 + i * 4;
          const dx = x - 320;
          const I = Math.pow(Math.cos((Math.PI * dx) / spacingPx), 2) * Math.exp(-Math.pow(dx / 240, 2));
          return <rect key={i} x={x} y="50" width="4.2" height="68" fill={col} fillOpacity={I} />;
        })}
        <text x="320" y="138" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="700">m = 0 (برژۆڵەی ناوەند)</text>

        {/* Intensity Graph */}
        <line x1="40" y1="245" x2="600" y2="245" stroke="#475569" />
        <polyline points={curvePts.join(' ')} fill="none" stroke={col} strokeWidth="3" />
        <text x="320" y="272" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700">
          گۆشەی یەکەم برژۆڵەی ڕووناک (m=1): θ₁ = {theta1Deg.toFixed(2)}°  |  d = {dUm.toFixed(1)} μm
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <label>درێژی شەپۆل λ: <b>{lambdaNm} nm</b> <input type="range" min={400} max={700} step={10} value={lambdaNm} onChange={(e) => setLambdaNm(+e.target.value)} /></label>
        <label>دووری نێوان درزەکان d: <b>{dUm.toFixed(1)} μm</b> <input type="range" min={1.5} max={8} step={0.5} value={dUm} onChange={(e) => setDUm(+e.target.value)} /></label>
        <button className={`btn ${inWater ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setInWater((w) => !w)}>
          {inWater ? 'لەژێر ئاودا (n=1.33) ✓' : 'بیخە ژێر ئاو (پرسیاری وزاری!)'}
        </button>
      </div>
    </div>
  );
};

// 14. Ch7: Laser Stimulated Emission Motion Graphic
export const SimCh7Laser: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [medium, setMedium] = useState<'red' | 'green' | 'blue'>('red');
  const [pump, setPump] = useState(70);
  const [running, setRunning] = useState(true);
  const photonsRef = useRef<{ x: number; y: number; vx: number; coherent: boolean }[]>([]);

  const colorMap = { red: '#ef4444', green: '#22c55e', blue: '#3b82f6' };
  const labelMap = { red: 'هیلیۆم - نیۆن (٦٣٢ nm — سوور)', green: 'لەیزەری سەوز (٥٣٢ nm)', blue: 'لەیزەری شین (٤٥٠ nm)' };

  useEffect(() => {
    let raf = 0;
    const col = colorMap[medium];
    const loop = () => {
      if (running) {
        if (Math.random() < pump / 260 && photonsRef.current.length < 36) {
          photonsRef.current.push({
            x: 100 + Math.random() * 280,
            y: 95 + Math.random() * 110,
            vx: Math.random() > 0.5 ? 4.2 : -4.2,
            coherent: true,
          });
        }
        photonsRef.current.forEach((p) => {
          p.x += p.vx;
          if (p.x < 76) { p.x = 76; p.vx = Math.abs(p.vx); }
          if (p.x > 406 && p.x < 420 && Math.random() < 0.72) {
            p.vx = -Math.abs(p.vx); // reflected by semi-transparent mirror
          }
        });
        photonsRef.current = photonsRef.current.filter((p) => p.x < 640);
      }

      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, c.width, c.height);

        // Cavity
        ctx.fillStyle = '#131d36';
        ctx.fillRect(72, 75, 340, 150);
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.strokeRect(72, 75, 340, 150);

        // Mirrors
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(62, 70, 12, 160);
        ctx.fillStyle = 'rgba(56,189,248,0.45)';
        ctx.fillRect(410, 70, 10, 160);

        // Excited Atoms
        for (let i = 0; i < 6; i++) {
          const ax = 120 + i * 50;
          const ay = i % 2 === 0 ? 115 : 185;
          ctx.beginPath();
          ctx.arc(ax, ay, 11, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251,191,36,0.22)';
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.stroke();
        }

        // Laser beam glow outside
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.25 + (pump / 100) * 0.45;
        ctx.fillRect(420, 134, 220, 32);
        ctx.globalAlpha = 1;

        // Photons
        photonsRef.current.forEach((p) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(p.x - 10, p.y);
          ctx.lineTo(p.x + 10, p.y);
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
        });

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 14px TajawalLocal, sans-serif';
        ctx.fillText(`ناوەندی چالاک: ${labelMap[medium]}`, 200, 38);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12.5px TajawalLocal';
        ctx.fillText('ئاوێنەی ١٠٠٪', 44, 255);
        ctx.fillText('ئاوێنەی نیمچە ڕوون', 370, 255);
        ctx.fillStyle = col;
        ctx.fillText('گورزەی لەیزەری هاوبار →', 465, 118);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [medium, pump, running]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={275} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />} {running ? 'وەستان' : 'بەردەوام'}
        </button>
        <button className={`btn ${medium === 'red' ? 'btn-rose' : 'btn-ghost'}`} onClick={() => setMedium('red')}>ناوەندی سوور</button>
        <button className={`btn ${medium === 'green' ? 'btn-emerald' : 'btn-ghost'}`} onClick={() => setMedium('green')}>ناوەندی سەوز</button>
        <button className={`btn ${medium === 'blue' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMedium('blue')}>ناوەندی شین</button>
        <label>وزەی پەمپکردن: <b>{pump}%</b> <input type="range" min={20} max={100} value={pump} onChange={(e) => setPump(+e.target.value)} /></label>
      </div>
    </div>
  );
};
