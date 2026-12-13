import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

// Helper to draw crisp canvas arrow
function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 3
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 10 * Math.cos(ang - 0.4), y2 - 10 * Math.sin(ang - 0.4));
  ctx.lineTo(x2 - 10 * Math.cos(ang + 0.4), y2 - 10 * Math.sin(ang + 0.4));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 1. Ch1: Rotating Disk (A vs B, v_t, a_c, a_t)
export const SimCh1Wheel: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [omega, setOmega] = useState(2.2);
  const [alpha, setAlpha] = useState(0);
  const [running, setRunning] = useState(true);
  const angleRef = useRef(0);
  const curOmegaRef = useRef(2.2);

  useEffect(() => {
    curOmegaRef.current = omega;
  }, [omega]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (running) {
        curOmegaRef.current = Math.max(-8, Math.min(8, curOmegaRef.current + alpha * dt));
        angleRef.current += curOmegaRef.current * dt;
      }
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        const w = c.width, h = c.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);

        const cx = 210, cy = 165, rA = 115, rB = 60;
        const th = angleRef.current;
        const wNow = curOmegaRef.current;

        // Disk
        ctx.beginPath();
        ctx.arc(cx, cy, rA + 10, 0, Math.PI * 2);
        ctx.fillStyle = '#13223d';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Inner track B
        ctx.beginPath();
        ctx.arc(cx, cy, rB, 0, Math.PI * 2);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);

        // Spokes
        for (let k = 0; k < 4; k++) {
          const a = th + (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + (rA + 10) * Math.cos(a), cy - (rA + 10) * Math.sin(a));
          ctx.strokeStyle = k === 0 ? '#94a3b8' : 'rgba(148,163,184,0.22)';
          ctx.lineWidth = k === 0 ? 2.5 : 1.2;
          ctx.stroke();
        }

        // Point A & B
        const ax = cx + rA * Math.cos(th), ay = cy - rA * Math.sin(th);
        const bx = cx + rB * Math.cos(th), by = cy - rB * Math.sin(th);

        // Tangential velocities (perpendicular CCW)
        const vScale = 14;
        drawArrow(ctx, ax, ay, ax - wNow * vScale * 1.15 * Math.sin(th), ay - wNow * vScale * 1.15 * Math.cos(th), '#fb7185', 3.5);
        drawArrow(ctx, bx, by, bx - wNow * vScale * 0.6 * Math.sin(th), by - wNow * vScale * 0.6 * Math.cos(th), '#34d399', 3);

        // Centripetal acceleration on A (towards center)
        const acLen = Math.min(70, wNow * wNow * 6);
        drawArrow(ctx, ax, ay, ax - acLen * Math.cos(th), ay + acLen * Math.sin(th), '#38bdf8', 3);

        // Dots
        ctx.fillStyle = '#fb7185';
        ctx.beginPath(); ctx.arc(ax, ay, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();

        // Live metrics on right
        const vA = Math.abs(wNow * 1.0);
        const vB = Math.abs(wNow * 0.5);
        const acA = wNow * wNow * 1.0;
        const atA = alpha * 1.0;
        const aTot = Math.hypot(acA, atA);

        ctx.fillStyle = '#13223d';
        ctx.fillRect(380, 26, 235, 276);
        ctx.strokeStyle = 'rgba(56,189,248,0.35)';
        ctx.strokeRect(380, 26, 235, 276);

        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.font = 'bold 13px TajawalLocal, sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`ω = ${wNow.toFixed(2)} rad/s   (هاوبەش)`, 396, 58);
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`خاڵی A (r=1.0m): v_A = ${vA.toFixed(2)} m/s`, 396, 94);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`خاڵی B (r=0.5m): v_B = ${vB.toFixed(2)} m/s`, 396, 126);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`a_c (A) = ${acA.toFixed(2)} m/s²`, 396, 166);
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(`a_t (A) = ${atA.toFixed(2)} m/s²`, 396, 198);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`a_total = ${aTot.toFixed(2)} m/s²`, 396, 232);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12.5px TajawalLocal, sans-serif';
        ctx.fillText('تێبینی: هەمیشە v_A = 2 × v_B', 396, 272);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [running, alpha]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={330} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginTop: 12 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running ? 'وەستان' : 'بەردەوامبوون'}
        </button>
        <button className="btn btn-ghost" onClick={() => { angleRef.current = 0; curOmegaRef.current = omega; setAlpha(0); }}>
          <RotateCcw size={15} /> ڕێکخستنەوە
        </button>
        <label style={{ fontSize: 13 }}>
          گۆشەخێرایی ω: <b>{omega.toFixed(1)} rad/s</b>
          <input type="range" min={0.5} max={6} step={0.1} value={omega} onChange={(e) => setOmega(+e.target.value)} style={{ marginRight: 8 }} />
        </label>
        <label style={{ fontSize: 13 }}>
          گۆشەتاودان α: <b>{alpha.toFixed(1)} rad/s²</b>
          <input type="range" min={-1.5} max={1.5} step={0.1} value={alpha} onChange={(e) => setAlpha(+e.target.value)} style={{ marginRight: 8 }} />
        </label>
      </div>
    </div>
  );
};

// 2. Ch1: Universal Gravitation Inverse-Square Law
export const SimCh1Gravity: React.FC = () => {
  const [m1, setM1] = useState(4);
  const [m2, setM2] = useState(2);
  const [dist, setDist] = useState(2); // relative r
  const forceRel = (m1 * m2) / (dist * dist);
  const x1 = 160;
  const x2 = x1 + dist * 95;
  const arrowLen = Math.min(95, 18 + forceRel * 16);

  return (
    <div>
      <svg viewBox="0 0 640 280" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <defs>
          <marker id="gArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
          </marker>
        </defs>
        {/* Distance line */}
        <line x1={x1} y1="210" x2={x2} y2="210" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 4" />
        <text x={(x1 + x2) / 2} y="234" textAnchor="middle" fill="#38bdf8" fontSize="15" fontWeight="700">r = {dist.toFixed(1)} m</text>
        {/* Mass 1 */}
        <circle cx={x1} cy="135" r={16 + m1 * 4} fill="#38bdf8" fillOpacity="0.35" stroke="#38bdf8" strokeWidth="3" />
        <text x={x1} y="140" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">m₁ = {m1}</text>
        {/* Mass 2 */}
        <circle cx={x2} cy="135" r={16 + m2 * 4} fill="#a78bfa" fillOpacity="0.35" stroke="#a78bfa" strokeWidth="3" />
        <text x={x2} y="140" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">m₂ = {m2}</text>
        {/* Equal & opposite gravitational forces */}
        <line x1={x1 + 20 + m1 * 4} y1="135" x2={x1 + 20 + m1 * 4 + arrowLen} y2="135" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#gArr)" />
        <line x1={x2 - 20 - m2 * 4} y1="135" x2={x2 - 20 - m2 * 4 - arrowLen} y2="135" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#gArr)" />
        <text x="320" y="42" textAnchor="middle" fill="#fbbf24" fontSize="17" fontWeight="800">
          F_g = G (m₁·m₂ / r²)  ⇒  ڕێژەی هێز = {forceRel.toFixed(2)} F₀
        </text>
        <text x="320" y="68" textAnchor="middle" fill="#94a3b8" fontSize="13" fontFamily="TajawalLocal">
          دووری بکە دووهێندە ← هێز دەبێتە چارەک (1/4)! هەردوو تەنەکە بە هەمان هێز یەکتر ڕادەکێشن.
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 12, fontSize: 13 }}>
        <label>بارستایی m₁: <b>{m1}</b> <input type="range" min={1} max={8} value={m1} onChange={(e) => setM1(+e.target.value)} /></label>
        <label>بارستایی m₂: <b>{m2}</b> <input type="range" min={1} max={8} value={m2} onChange={(e) => setM2(+e.target.value)} /></label>
        <label>دووری r: <b>{dist.toFixed(1)}</b> <input type="range" min={1} max={4} step={0.5} value={dist} onChange={(e) => setDist(+e.target.value)} /></label>
      </div>
    </div>
  );
};

// 3. Ch2: Interactive Torque Seesaw Balance
export const SimCh2Torque: React.FC = () => {
  const [f1, setF1] = useState(40);
  const [d1, setD1] = useState(2.0);
  const [f2, setF2] = useState(40);
  const [d2, setD2] = useState(2.0);
  const [theta2, setTheta2] = useState(90);

  const tau1 = f1 * d1; // CCW (+)
  const tau2 = -f2 * d2 * Math.sin((theta2 * Math.PI) / 180); // CW (-)
  const netTau = tau1 + tau2;
  const balanced = Math.abs(netTau) < 1.5;
  const tilt = balanced ? 0 : Math.max(-22, Math.min(22, -netTau * 0.25));

  return (
    <div>
      <svg viewBox="0 0 640 290" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <defs>
          <marker id="tqA" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
          </marker>
          <marker id="tqB" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
          </marker>
        </defs>
        {/* Status Banner */}
        <rect x="190" y="14" width="260" height="36" rx="10" fill={balanced ? 'rgba(52,211,153,0.18)' : 'rgba(251,113,133,0.18)'} stroke={balanced ? '#34d399' : '#fb7185'} />
        <text x="320" y="38" textAnchor="middle" fill={balanced ? '#34d399' : '#fb7185'} fontSize="14.5" fontWeight="800" fontFamily="TajawalLocal">
          {balanced ? 'هاوسەنگی بەخول (Στ = 0) ✓' : `ناهاوسەنگە: Στ = ${netTau.toFixed(1)} N·m`}
        </text>
        {/* Fulcrum */}
        <polygon points="320,175 292,235 348,235" fill="#334155" stroke="#fbbf24" strokeWidth="2.5" />
        {/* Rotating Beam */}
        <g transform={`rotate(${tilt} 320 175)`}>
          <rect x="90" y="167" width="460" height="16" rx="6" fill="#475569" stroke="#cbd5e1" strokeWidth="2" />
          {/* Left Force F1 (down -> CCW +) */}
          <line x1={320 - d1 * 65} y1="167" x2={320 - d1 * 65} y2={167 - f1 * 0.9} stroke="#38bdf8" strokeWidth="4" />
          <line x1={320 - d1 * 65} y1={167 - f1 * 0.9} x2={320 - d1 * 65} y2="162" stroke="#38bdf8" strokeWidth="4" markerEnd="url(#tqB)" />
          <text x={320 - d1 * 65} y={154 - f1 * 0.9} textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="700">F₁={f1}N (τ₁=+{tau1.toFixed(1)})</text>
          {/* Right Force F2 at angle theta2 (down -> CW -) */}
          {(() => {
            const px = 320 + d2 * 65;
            const rad = (theta2 * Math.PI) / 180;
            const len = Math.max(28, f2 * 0.95);
            const sx = px + len * Math.cos(rad);
            const sy = 167 - len * Math.sin(rad);
            return (
              <g>
                <line x1={sx} y1={sy} x2={px} y2="162" stroke="#fb7185" strokeWidth="4" markerEnd="url(#tqA)" />
                <text x={sx + 10} y={sy - 6} textAnchor="middle" fill="#fb7185" fontSize="13" fontWeight="700">F₂={f2}N, θ={theta2}° (τ₂={tau2.toFixed(1)})</text>
              </g>
            );
          })()}
        </g>
        <text x="320" y="268" textAnchor="middle" fill="#94a3b8" fontSize="13" fontFamily="TajawalLocal">
          τ₁ = +{tau1.toFixed(1)} N·m  |  τ₂ = {tau2.toFixed(1)} N·m  |  بەرەنجام = {netTau.toFixed(1)} N·m
        </text>
      </svg>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10, marginTop: 12, fontSize: 12.5 }}>
        <label>هێزی چەپ F₁: <b>{f1} N</b><br /><input type="range" min={10} max={80} value={f1} onChange={(e) => setF1(+e.target.value)} style={{ width: '100%' }} /></label>
        <label>باسکی چەپ d₁: <b>{d1.toFixed(1)} m</b><br /><input type="range" min={0.5} max={3} step={0.1} value={d1} onChange={(e) => setD1(+e.target.value)} style={{ width: '100%' }} /></label>
        <label>هێزی ڕاست F₂: <b>{f2} N</b><br /><input type="range" min={10} max={80} value={f2} onChange={(e) => setF2(+e.target.value)} style={{ width: '100%' }} /></label>
        <label>باسکی ڕاست d₂: <b>{d2.toFixed(1)} m</b><br /><input type="range" min={0.5} max={3} step={0.1} value={d2} onChange={(e) => setD2(+e.target.value)} style={{ width: '100%' }} /></label>
        <label>گۆشەی θ₂: <b>{theta2}°</b><br /><input type="range" min={15} max={90} step={5} value={theta2} onChange={(e) => setTheta2(+e.target.value)} style={{ width: '100%' }} /></label>
      </div>
    </div>
  );
};

// 4. Ch2: Rolling Race Down an Incline (Solid Sphere vs Disk vs Hollow Sphere vs Hoop)
export const SimCh2Rolling: React.FC = () => {
  const [racing, setRacing] = useState(false);
  const [t, setT] = useState(0);

  const racers = [
    { name: 'گۆی پتەو (⅖ mr²)', c: 2 / 5, col: '#34d399', formula: '√(10/7 gh)' },
    { name: 'پەپکەی پتەو (½ mr²)', c: 1 / 2, col: '#38bdf8', formula: '√(4/3 gh)' },
    { name: 'گۆی ناوبۆش (⅔ mr²)', c: 2 / 3, col: '#fbbf24', formula: '√(6/5 gh)' },
    { name: 'ئەڵقە (1 mr²)', c: 1, col: '#fb7185', formula: '√(gh)' },
  ];

  useEffect(() => {
    if (!racing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((prev) => {
        const next = prev + dt;
        if (next >= 2.8) { setRacing(false); return 2.8; }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [racing]);

  return (
    <div>
      <svg viewBox="0 0 640 310" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <text x="320" y="28" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="800" fontFamily="TajawalLocal">
          پێشبڕکێی خلۆربوونەوە لەسەر لێژی (بێ پشتبەستن بە بارستایی و نیوەتیرە!)
        </text>
        {racers.map((r, i) => {
          const y0 = 62 + i * 62;
          const acc = 120 / (1 + r.c); // a = g sinθ / (1+c)
          const dist = Math.min(410, 0.5 * acc * t * t * 1.45);
          const x = 68 + dist;
          const rot = (dist / 16) * (180 / Math.PI);
          const transPct = Math.round((1 / (1 + r.c)) * 100);
          return (
            <g key={i}>
              <line x1="55" y1={y0 + 26} x2="500" y2={y0 + 26} stroke="#334155" strokeWidth="2.5" />
              <line x1="478" y1={y0 - 4} x2="478" y2={y0 + 26} stroke="#34d399" strokeDasharray="3 3" />
              {/* Rolling object */}
              <g transform={`translate(${x},${y0 + 9}) rotate(${rot})`}>
                <circle r="15" fill={r.c === 1 ? 'none' : r.col} fillOpacity={r.c === 2 / 3 ? 0.18 : 0.4} stroke={r.col} strokeWidth={r.c === 1 ? 5 : 3} />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#fff" strokeWidth="1.8" />
              </g>
              <text x="512" y={y0 + 6} fill={r.col} fontSize="12.5" fontWeight="700" fontFamily="TajawalLocal">{r.name}</text>
              <text x="512" y={y0 + 23} fill="#94a3b8" fontSize="11.5">v = {r.formula} | KE_t={transPct}%</text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <button className="btn btn-primary" onClick={() => { if (t >= 2.75) setT(0); setRacing(true); }}>
          <Play size={16} /> دەستپێکردنی پێشبڕکێ
        </button>
        <button className="btn btn-ghost" onClick={() => { setRacing(false); setT(0); }}>
          <RotateCcw size={15} /> دووبارەکردنەوە
        </button>
      </div>
    </div>
  );
};

// 5. Ch3: Live SHM Spring + Pendulum + Energy Bars
export const SimCh3SHM: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mass, setMass] = useState(1.0);
  const [k, setK] = useState(25);
  const [amp, setAmp] = useState(65);
  const [running, setRunning] = useState(true);
  const tRef = useRef(0);

  const omega = Math.sqrt(k / mass);
  const period = (2 * Math.PI) / omega;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (running) tRef.current += dt;
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        const w = c.width, h = c.height;
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);

        const t = tRef.current;
        const x = amp * Math.cos(omega * t);
        const eqX = 185;
        const blockX = eqX + x;

        // Wall & Spring
        ctx.fillStyle = '#334155';
        ctx.fillRect(28, 55, 14, 75);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(42, 92);
        const coils = 10;
        const span = blockX - 24 - 42;
        for (let i = 1; i <= coils; i++) {
          const sx = 42 + (i - 0.5) * (span / coils);
          const sy = i % 2 === 0 ? 74 : 110;
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(blockX - 24, 92);
        ctx.stroke();

        // Eq line
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#34d399';
        ctx.beginPath(); ctx.moveTo(eqX, 45); ctx.lineTo(eqX, 142); ctx.stroke();
        ctx.setLineDash([]);

        // Block
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(blockX - 24, 68, 48, 48);
        ctx.strokeStyle = '#38bdf8';
        ctx.strokeRect(blockX - 24, 68, 48, 48);

        // Restoring force vector
        drawArrow(ctx, blockX, 92, blockX - x * 0.9, 92, '#fb7185', 3.5);

        // Live scrolling sine graph below
        ctx.strokeStyle = '#334155';
        ctx.beginPath(); ctx.moveTo(35, 225); ctx.lineTo(395, 225); ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let px = 0; px <= 350; px += 3) {
          const tt = t - (350 - px) * 0.012;
          const yy = 225 - (amp * 0.72) * Math.cos(omega * tt);
          if (px === 0) ctx.moveTo(40 + px, yy);
          else ctx.lineTo(40 + px, yy);
        }
        ctx.stroke();

        // Energy Bars on right
        const peFrac = Math.pow(Math.cos(omega * t), 2);
        const keFrac = Math.pow(Math.sin(omega * t), 2);
        ctx.fillStyle = '#13223d';
        ctx.fillRect(420, 32, 198, 258);
        ctx.strokeStyle = 'rgba(56,189,248,0.35)';
        ctx.strokeRect(420, 32, 198, 258);

        const baseY = 232, maxH = 140;
        // PE bar
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(448, baseY - peFrac * maxH, 34, peFrac * maxH);
        // KE bar
        ctx.fillStyle = '#34d399';
        ctx.fillRect(502, baseY - keFrac * maxH, 34, keFrac * maxH);
        // ME bar (always 100%)
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(556, baseY - maxH, 34, maxH);

        ctx.font = 'bold 13px TajawalLocal, sans-serif';
        ctx.fillStyle = '#fbbf24'; ctx.fillText('PE', 456, 252);
        ctx.fillStyle = '#34d399'; ctx.fillText('KE', 510, 252);
        ctx.fillStyle = '#fb7185'; ctx.fillText('ME', 563, 252);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`T = ${period.toFixed(2)} s  |  f = ${(1 / period).toFixed(2)} Hz`, 436, 62);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [omega, amp, period, running]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={305} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />} {running ? 'وەستان' : 'بەردەوام'}
        </button>
        <label>بارستایی m: <b>{mass.toFixed(1)} kg</b> <input type="range" min={0.4} max={4} step={0.2} value={mass} onChange={(e) => setMass(+e.target.value)} /></label>
        <label>نەگۆڕی سپرینگ k: <b>{k} N/m</b> <input type="range" min={10} max={80} step={5} value={k} onChange={(e) => setK(+e.target.value)} /></label>
        <label>فراوانی A: <b>{amp}</b> <input type="range" min={25} max={80} value={amp} onChange={(e) => setAmp(+e.target.value)} /></label>
      </div>
    </div>
  );
};

// 6. Ch3: Standing Waves & Superposition
export const SimCh3Waves: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [harmonic, setHarmonic] = useState(3);
  const [running, setRunning] = useState(true);
  const tRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      if (running) tRef.current += 0.055;
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        const w = c.width, h = c.height;
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);

        const x0 = 55, L = 530, midY = 155, A = 72;
        // Center line
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#334155';
        ctx.beginPath(); ctx.moveTo(x0, midY); ctx.lineTo(x0 + L, midY); ctx.stroke();
        ctx.setLineDash([]);

        // Envelope ghost
        ctx.strokeStyle = 'rgba(167,139,250,0.32)';
        ctx.lineWidth = 1.8;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let px = 0; px <= L; px += 4) {
            const y = midY + sgn * A * Math.sin((harmonic * Math.PI * px) / L);
            if (px === 0) ctx.moveTo(x0 + px, y); else ctx.lineTo(x0 + px, y);
          }
          ctx.stroke();
        }

        // Animated standing string
        const phase = Math.cos(tRef.current);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let px = 0; px <= L; px += 3) {
          const y = midY - A * Math.sin((harmonic * Math.PI * px) / L) * phase;
          if (px === 0) ctx.moveTo(x0 + px, y); else ctx.lineTo(x0 + px, y);
        }
        ctx.stroke();

        // Nodes & Antinodes
        for (let i = 0; i <= harmonic; i++) {
          const nx = x0 + (i * L) / harmonic;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath(); ctx.arc(nx, midY, 6, 0, Math.PI * 2); ctx.fill();
          ctx.font = 'bold 12px TajawalLocal';
          ctx.fillText('N', nx - 4, midY + 24);
        }
        for (let i = 0; i < harmonic; i++) {
          const ax = x0 + ((i + 0.5) * L) / harmonic;
          ctx.fillStyle = '#34d399';
          ctx.font = 'bold 12px TajawalLocal';
          ctx.fillText('A', ax - 4, midY - A - 10);
        }

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 15px TajawalLocal, sans-serif';
        ctx.fillText(`هارمۆنی n = ${harmonic}  |  گرێ (N) = ${harmonic + 1}  |  سک (A) = ${harmonic}  |  λ = 2L / ${harmonic}`, 125, 34);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [harmonic, running]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={280} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />} {running ? 'وەستان' : 'بەردەوام'}
        </button>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className={`btn ${harmonic === n ? 'btn-gold' : 'btn-ghost'}`} onClick={() => setHarmonic(n)}>
            هارمۆنی {n}
          </button>
        ))}
      </div>
    </div>
  );
};

// 7. Ch4: Live Doppler Effect & Sonic Boom / Mach Cone
export const SimCh4Doppler: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mach, setMach] = useState(0.5); // v_s / v_sound
  const [running, setRunning] = useState(true);
  const stateRef = useRef<{ sx: number; rings: { x: number; r: number }[]; frame: number }>({ sx: 140, rings: [], frame: 0 });

  useEffect(() => {
    let raf = 0;
    const vSound = 2.0;
    const loop = () => {
      const st = stateRef.current;
      if (running) {
        st.frame++;
        st.sx += vSound * mach;
        if (st.sx > 580) { st.sx = 70; st.rings = []; }
        if (st.frame % 14 === 0) st.rings.push({ x: st.sx, r: 2 });
        st.rings.forEach((ring) => { ring.r += vSound; });
        st.rings = st.rings.filter((ring) => ring.r < 320);
      }
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d')!;
        const w = c.width, h = c.height;
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);

        st.rings.forEach((ring) => {
          ctx.beginPath();
          ctx.arc(ring.x, 155, ring.r, 0, Math.PI * 2);
          ctx.strokeStyle = mach > 1 ? 'rgba(251,113,133,0.65)' : mach === 1 ? 'rgba(251,191,36,0.75)' : 'rgba(56,189,248,0.65)';
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        // Source dot
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(st.sx, 155, 8, 0, Math.PI * 2); ctx.fill();

        const f0 = 1000;
        const fFront = mach < 0.99 ? `${Math.round(f0 / (1 - mach))} Hz` : 'شەپۆلی شۆک!';
        const fBack = `${Math.round(f0 / (1 + mach))} Hz`;
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 13.5px TajawalLocal, sans-serif';
        ctx.fillText(`خێرایی سەرچاوە = ${(mach * 340).toFixed(0)} m/s (${mach.toFixed(2)} Mach)`, 24, 30);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`پێش سەرچاوە (نزیکبوونەوە): ${fFront}`, 24, 286);
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`پشت سەرچاوە (دوورکەوتنەوە): ${fBack}`, 345, 286);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mach, running]);

  return (
    <div>
      <canvas dir="ltr" ref={canvasRef} width={640} height={305} style={{ width: '100%', borderRadius: 14, display: 'block' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />} {running ? 'وەستان' : 'بەردەوام'}
        </button>
        <label>ڕێژەی خێرایی (v_s / v): <b>{mach.toFixed(2)}</b> <input type="range" min={0} max={1.5} step={0.1} value={mach} onChange={(e) => setMach(+e.target.value)} /></label>
        <button className="btn btn-ghost" onClick={() => setMach(0)}>وەستاو</button>
        <button className="btn btn-ghost" onClick={() => setMach(0.5)}>ژێردەنگ</button>
        <button className="btn btn-gold" onClick={() => setMach(1.0)}>دیواری دەنگ</button>
        <button className="btn btn-rose" onClick={() => setMach(1.4)}>قووچەکی ماخ</button>
      </div>
    </div>
  );
};

// 8. Ch4: Open vs Closed Pipe Interactive Harmonic Visualizer
export const SimCh4Pipes: React.FC = () => {
  const [pipeType, setPipeType] = useState<'open' | 'closed'>('open');
  const [n, setN] = useState(1);
  const [lengthM, setLengthM] = useState(1.0);
  const v = 340;

  const validN = pipeType === 'closed' ? (n % 2 === 0 ? n + 1 : n) : n;
  const lambda = pipeType === 'open' ? (2 * lengthM) / validN : (4 * lengthM) / validN;
  const freq = v / lambda;

  const pts1: string[] = [];
  const pts2: string[] = [];
  const x0 = 90, pw = 460, midY = 145, amp = 44;
  for (let i = 0; i <= 120; i++) {
    const frac = i / 120;
    const x = x0 + frac * pw;
    const val =
      pipeType === 'open'
        ? Math.cos(validN * Math.PI * frac)
        : Math.sin((validN * Math.PI * frac) / 2);
    pts1.push(`${x},${midY - amp * val}`);
    pts2.push(`${x},${midY + amp * val}`);
  }

  return (
    <div>
      <svg viewBox="0 0 640 275" style={{ width: '100%', borderRadius: 14, background: '#0a1222', display: 'block' }}>
        <text x="320" y="34" textAnchor="middle" fill="#fbbf24" fontSize="15" fontWeight="800" fontFamily="TajawalLocal">
          {pipeType === 'open' ? 'بۆڕی دوولا کراوە (هەموو هارمۆنییەکان)' : 'بۆڕی یەک لا داخراو (تەنها هارمۆنی تاکەکان!)'}
        </text>
        {/* Pipe walls */}
        <line x1={x0} y1={midY - 52} x2={x0 + pw} y2={midY - 52} stroke="#94a3b8" strokeWidth="4" />
        <line x1={x0} y1={midY + 52} x2={x0 + pw} y2={midY + 52} stroke="#94a3b8" strokeWidth="4" />
        {pipeType === 'closed' && (
          <line x1={x0} y1={midY - 54} x2={x0} y2={midY + 54} stroke="#fb7185" strokeWidth="8" />
        )}
        <polyline points={pts1.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="3.5" />
        <polyline points={pts2.join(' ')} fill="none" stroke="#fb923c" strokeWidth="2.5" strokeDasharray="5 4" />
        <text x="320" y="242" textAnchor="middle" fill="#34d399" fontSize="15" fontWeight="800">
          n = {validN}   |   λ = {lambda.toFixed(2)} m   |   f = {freq.toFixed(1)} Hz   (v = 340 m/s)
        </text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className={`btn ${pipeType === 'open' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPipeType('open')}>
          بۆڕی دوولا کراوە
        </button>
        <button className={`btn ${pipeType === 'closed' ? 'btn-rose' : 'btn-ghost'}`} onClick={() => { setPipeType('closed'); if (n % 2 === 0) setN(1); }}>
          بۆڕی یەک لا داخراو
        </button>
        {(pipeType === 'open' ? [1, 2, 3, 4] : [1, 3, 5, 7]).map((h) => (
          <button key={h} className={`btn ${validN === h ? 'btn-gold' : 'btn-ghost'}`} onClick={() => setN(h)}>
            هارمۆنی {h}
          </button>
        ))}
        <label>درێژی L: <b>{lengthM.toFixed(1)} m</b> <input type="range" min={0.5} max={3} step={0.5} value={lengthM} onChange={(e) => setLengthM(+e.target.value)} /></label>
      </div>
    </div>
  );
};
