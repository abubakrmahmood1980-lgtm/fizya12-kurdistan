import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, ArrowUpDown } from 'lucide-react';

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
  ctx.lineTo(x2 - 9 * Math.cos(ang - 0.42), y2 - 9 * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - 9 * Math.cos(ang + 0.42), y2 - 9 * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 15. Ch2: Pulley + Incline Mass Dynamics (sim-ch2-pulley)
// ============================================================================
export const SimCh2Pulley: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mass, setMass] = useState(4.0); // kg
  const [angleDeg, setAngleDeg] = useState(35); // deg
  const [inertiaFactor, setInertiaFactor] = useState(0.5); // c in I = c M_p R^2
  const [running, setRunning] = useState(true);

  const PULLEY_MASS = 4.0; // kg
  const PULLEY_R = 0.25; // m
  const G = 9.81;

  const stateRef = useRef({ s: 0, v: 0, wheelAngle: 0, pauseTimer: 0 });

  // Exact coupled dynamics:
  // Block: m g sin(θ) - F_T = m a
  // Pulley: τ = F_T R = I α = (c M_p R^2)(a / R) => F_T = c M_p a
  // => a = (m g sin(θ)) / (m + c M_p)
  const rad = (angleDeg * Math.PI) / 180;
  const inertiaI = inertiaFactor * PULLEY_MASS * PULLEY_R * PULLEY_R;
  const accel = (mass * G * Math.sin(rad)) / (mass + inertiaFactor * PULLEY_MASS);
  const tension = inertiaFactor * PULLEY_MASS * accel;
  const alpha = accel / PULLEY_R;
  const torque = tension * PULLEY_R;

  const resetSim = () => {
    stateRef.current = { s: 0, v: 0, wheelAngle: 0, pauseTimer: 0 };
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const TRACK_LEN_M = 2.6;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (running) {
        if (st.pauseTimer > 0) {
          st.pauseTimer -= dt;
          if (st.pauseTimer <= 0) {
            st.s = 0;
            st.v = 0;
          }
        } else {
          st.v += accel * dt;
          st.s += st.v * dt;
          st.wheelAngle += (st.v * dt) / PULLEY_R;
          if (st.s >= TRACK_LEN_M) {
            st.s = TRACK_LEN_M;
            st.pauseTimer = 0.75;
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d')!;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';

        // Incline geometry (top-left apex going down-right)
        const baseY = 295;
        const rampLenPx = 285;
        const topX = 95;
        const topY = baseY - rampLenPx * Math.sin(rad);
        const botX = topX + rampLenPx * Math.cos(rad);
        const botY = baseY;

        // Ground line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, baseY);
        ctx.lineTo(410, baseY);
        ctx.stroke();

        // Incline Triangle
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.lineTo(botX, botY);
        ctx.lineTo(topX, botY);
        ctx.closePath();
        ctx.fillStyle = '#13223d';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Angle arc at bottom-right corner
        ctx.beginPath();
        ctx.arc(botX, botY, 36, Math.PI, Math.PI + rad, false);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px TajawalLocal, sans-serif';
        ctx.fillText(`θ=${angleDeg}°`, botX - 66, botY - 8);

        // Pulley center slightly above-left of apex so rope runs parallel to ramp
        const pulleyRpx = 26;
        const perpX = Math.sin(rad);
        const perpY = -Math.cos(rad);
        const px = topX + perpX * (pulleyRpx + 2) - Math.cos(rad) * 14;
        const py = topY + perpY * (pulleyRpx + 2) - Math.sin(rad) * 14;

        // Pulley mount bracket
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(topX, topY + 6);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Block position along ramp
        const progress = st.s / TRACK_LEN_M;
        const distPx = 38 + progress * (rampLenPx - 78);
        const bx = topX + Math.cos(rad) * distPx + perpX * 19;
        const by = topY + Math.sin(rad) * distPx + perpY * 19;

        // Taut Rope from pulley tangent to block
        const ropeStartX = px + perpX * pulleyRpx;
        const ropeStartY = py + perpY * pulleyRpx;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ropeStartX, ropeStartY);
        ctx.lineTo(bx - Math.cos(rad) * 18, by - Math.sin(rad) * 18);
        ctx.stroke();

        // Pulley wheel
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(st.wheelAngle);
        ctx.beginPath();
        ctx.arc(0, 0, pulleyRpx, 0, Math.PI * 2);
        ctx.fillStyle = inertiaFactor === 0 ? 'rgba(56,189,248,0.12)' : '#1e293b';
        ctx.fill();
        ctx.strokeStyle = inertiaFactor >= 0.8 ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = inertiaFactor >= 0.8 ? 5.5 : 3;
        ctx.stroke();
        // Spokes
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(pulleyRpx * Math.cos(a), pulleyRpx * Math.sin(a));
          ctx.strokeStyle = k === 0 ? '#fbbf24' : 'rgba(148,163,184,0.45)';
          ctx.lineWidth = k === 0 ? 2.8 : 1.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.restore();

        // Sliding Block
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rad);
        const boxW = 38 + mass * 1.1;
        const boxH = 30 + mass * 0.7;
        ctx.fillStyle = '#0ea5e9';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px TajawalLocal, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${mass.toFixed(1)}kg`, 0, 4);
        ctx.restore();

        // Force arrows on block: mg sin(θ) down incline & F_T up incline
        const mgSinLen = Math.min(72, 18 + mass * Math.sin(rad) * 5.2);
        drawArrow(
          ctx,
          bx,
          by,
          bx + Math.cos(rad) * mgSinLen,
          by + Math.sin(rad) * mgSinLen,
          '#fb7185',
          3
        );
        if (tension > 0.2) {
          const ftLen = Math.min(62, 14 + tension * 1.4);
          drawArrow(
            ctx,
            bx,
            by,
            bx - Math.cos(rad) * ftLen,
            by - Math.sin(rad) * ftLen,
            '#fbbf24',
            3
          );
        }

        // Right-side Telemetry HUD
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#13223d';
        ctx.fillRect(422, 18, 202, 304);
        ctx.strokeStyle = 'rgba(56,189,248,0.4)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(422, 18, 202, 304);

        ctx.font = 'bold 13px TajawalLocal, sans-serif';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('پێوانەکانی مەکرە و لێژی', 436, 46);

        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillStyle = '#34d399';
        ctx.fillText(`a  = ${accel.toFixed(2)} m/s²`, 436, 82);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`FT = ${tension.toFixed(2)} N`, 436, 114);
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(`α  = ${alpha.toFixed(2)} rad/s²`, 436, 146);
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`τ  = ${torque.toFixed(2)} N·m`, 436, 178);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`I  = ${inertiaI.toFixed(3)} kg·m²`, 436, 210);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`v  = ${st.v.toFixed(2)} m/s`, 436, 242);

        ctx.font = '11.5px TajawalLocal, sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`Mp=4kg , R=0.25m , c=${inertiaFactor.toFixed(1)}`, 436, 276);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('سوور: mgsinθ | زەرد: FT', 436, 302);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mass, angleDeg, inertiaFactor, running, accel, tension, alpha, torque, inertiaI, rad]);

  return (
    <div>
      <canvas
        dir="ltr"
        ref={canvasRef}
        width={640}
        height={340}
        style={{ width: '100%', borderRadius: 14, display: 'block' }}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running ? 'وەستان' : 'بەردەوامبوون'}
        </button>
        <button className="btn btn-ghost" onClick={resetSim}>
          <RotateCcw size={15} /> دووبارەکردنەوە
        </button>
        <label>
          بارستایی m: <b>{mass.toFixed(1)} kg</b>
          <input type="range" min={1} max={12} step={0.5} value={mass} onChange={(e) => setMass(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          گۆشەی لێژی θ: <b>{angleDeg}°</b>
          <input type="range" min={15} max={65} step={1} value={angleDeg} onChange={(e) => setAngleDeg(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          هاوکۆلکەی مەکرە c: <b>{inertiaFactor.toFixed(1)}</b>
          <input type="range" min={0} max={1} step={0.1} value={inertiaFactor} onChange={(e) => setInertiaFactor(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <button className={`btn ${inertiaFactor === 0 ? 'btn-emerald' : 'btn-ghost'}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setInertiaFactor(0)}>
          مەکرەی بێ بارستایی (c = 0)
        </button>
        <button className={`btn ${inertiaFactor === 0.5 ? 'btn-emerald' : 'btn-ghost'}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setInertiaFactor(0.5)}>
          پەپکەی پتەو (c = 0.5)
        </button>
        <button className={`btn ${inertiaFactor === 1 ? 'btn-emerald' : 'btn-ghost'}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setInertiaFactor(1)}>
          ئەڵقە / لوولەکی ناوبۆش (c = 1.0)
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 16. Ch3: Simple Pendulum Planet Lab (sim-ch3-pendulum)
// ============================================================================
interface PlanetDef {
  id: string;
  nameKu: string;
  nameEn: string;
  g: number;
  color: string;
  ground: string;
}

const PLANETS: PlanetDef[] = [
  { id: 'earth', nameKu: 'زەوی', nameEn: 'Earth', g: 9.81, color: '#38bdf8', ground: '#0f2942' },
  { id: 'moon', nameKu: 'مانگ', nameEn: 'Moon', g: 1.62, color: '#cbd5e1', ground: '#1e293b' },
  { id: 'mars', nameKu: 'مەریخ', nameEn: 'Mars', g: 3.71, color: '#fb7185', ground: '#3b1822' },
  { id: 'jupiter', nameKu: 'موشتەری', nameEn: 'Jupiter', g: 24.8, color: '#fbbf24', ground: '#382610' },
];

export const SimCh3Pendulum: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [planetId, setPlanetId] = useState('earth');
  const [lengthM, setLengthM] = useState(1.2);
  const [bobMass, setBobMass] = useState(2.5);
  const [running, setRunning] = useState(true);
  const timeRef = useRef(0);

  const planet = PLANETS.find((p) => p.id === planetId) || PLANETS[0];
  const omega = Math.sqrt(planet.g / lengthM);
  const period = 2 * Math.PI * Math.sqrt(lengthM / planet.g);
  const freq = 1 / period;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const maxAngle = (24 * Math.PI) / 180;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (running) {
        timeRef.current += dt;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d')!;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';

        // Planet horizon floor
        ctx.fillStyle = planet.ground;
        ctx.fillRect(0, 298, 412, 42);
        ctx.strokeStyle = planet.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 298);
        ctx.lineTo(412, 298);
        ctx.stroke();

        const pivotX = 205;
        const pivotY = 38;
        const lenPx = 76 + ((lengthM - 0.4) / 2.1) * 145;

        // Ceiling bar
        ctx.fillStyle = '#334155';
        ctx.fillRect(pivotX - 65, pivotY - 12, 130, 12);
        ctx.strokeStyle = '#94a3b8';
        ctx.strokeRect(pivotX - 65, pivotY - 12, 130, 12);

        // Dashed equilibrium vertical
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX, pivotY + lenPx + 24);
        ctx.stroke();
        ctx.restore();

        // Swing arc trace
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, lenPx, Math.PI / 2 - maxAngle, Math.PI / 2 + maxAngle);
        ctx.strokeStyle = 'rgba(56,189,248,0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Current angle & bob coords
        const phase = omega * timeRef.current;
        const theta = maxAngle * Math.cos(phase);
        const bobX = pivotX + lenPx * Math.sin(theta);
        const bobY = pivotY + lenPx * Math.cos(theta);
        const bobR = 12 + bobMass * 1.4;

        // String
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // Velocity tangent arrow (max at bottom, 0 at ends)
        const vNorm = -Math.sin(phase);
        const tx = Math.cos(theta);
        const ty = -Math.sin(theta);
        if (Math.abs(vNorm) > 0.08) {
          drawArrow(ctx, bobX, bobY, bobX + tx * vNorm * 52, bobY + ty * vNorm * 52, '#fbbf24', 3);
        }

        // Restoring force arrow (towards center, max at ends)
        const fNorm = -Math.cos(phase);
        if (Math.abs(fNorm) > 0.08) {
          drawArrow(ctx, bobX, bobY, bobX + tx * fNorm * 40, bobY + ty * fNorm * 40, '#fb7185', 2.5);
        }

        // Pendulum Bob
        ctx.beginPath();
        ctx.arc(bobX, bobY, bobR, 0, Math.PI * 2);
        ctx.fillStyle = planet.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#090e1a';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${bobMass.toFixed(1)}kg`, bobX, bobY + 4);

        // Pivot dot
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();

        // Planet label on horizon
        ctx.textAlign = 'left';
        ctx.fillStyle = planet.color;
        ctx.font = 'bold 14px TajawalLocal, sans-serif';
        ctx.fillText(`${planet.nameKu} (${planet.nameEn}) — g = ${planet.g} m/s²`, 16, 323);

        // Telemetry Panel on right
        ctx.fillStyle = '#13223d';
        ctx.fillRect(422, 18, 202, 304);
        ctx.strokeStyle = 'rgba(56,189,248,0.4)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(422, 18, 202, 304);

        ctx.font = 'bold 14px TajawalLocal, sans-serif';
        ctx.fillStyle = planet.color;
        ctx.fillText(`هەسارە: ${planet.nameKu}`, 436, 46);

        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillStyle = '#34d399';
        ctx.fillText(`T = ${period.toFixed(3)} s`, 436, 80);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`f = ${freq.toFixed(3)} Hz`, 436, 108);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`L = ${lengthM.toFixed(1)} m`, 436, 136);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`m = ${bobMass.toFixed(1)} kg`, 436, 162);
        ctx.font = '11px TajawalLocal, sans-serif';
        ctx.fillStyle = '#fde68a';
        ctx.fillText('(بارستایی کاریگەر نییە لەسەر T)', 436, 178);

        // Live PE & KE Bars
        const peFrac = Math.cos(phase) * Math.cos(phase);
        const keFrac = Math.sin(phase) * Math.sin(phase);
        ctx.font = 'bold 12px TajawalLocal, sans-serif';
        ctx.fillStyle = '#fb7185';
        ctx.fillText('PE (وزەی ماتە)', 436, 198);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(436, 206, 170, 12);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(436, 206, 170 * peFrac, 12);

        ctx.fillStyle = '#34d399';
        ctx.fillText('KE (وزەی جووڵە)', 436, 238);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(436, 246, 170, 12);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(436, 246, 170 * keFrac, 12);

        ctx.fillStyle = '#fbbf24';
        ctx.font = '11.5px TajawalLocal, sans-serif';
        ctx.fillText('T = 2π√(L/g) — تەنها L و g!', 436, 290);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('زەرد = v  |  سوور = F_rest', 436, 310);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [planet, lengthM, bobMass, running, omega, period, freq]);

  return (
    <div>
      <canvas
        dir="ltr"
        ref={canvasRef}
        width={640}
        height={340}
        style={{ width: '100%', borderRadius: 14, display: 'block' }}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {PLANETS.map((p) => (
          <button
            key={p.id}
            className={`btn ${planetId === p.id ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={() => setPlanetId(p.id)}
          >
            {p.nameKu} (g={p.g})
          </button>
        ))}
        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={14} /> : <Play size={14} />}
          {running ? 'وەستان' : 'بەردەوامبوون'}
        </button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', marginTop: 10, fontSize: 13 }}>
        <label>
          درێژی پەت L: <b>{lengthM.toFixed(1)} m</b>
          <input type="range" min={0.4} max={2.5} step={0.1} value={lengthM} onChange={(e) => setLengthM(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          بارستایی تۆپ m: <b>{bobMass.toFixed(1)} kg</b>
          <input type="range" min={0.5} max={10} step={0.5} value={bobMass} onChange={(e) => setBobMass(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <span className="pill pill-gold">سەرنج بدە: گۆڕینی m هیچ کاریگەرییەکی لەسەر T نییە!</span>
      </div>
    </div>
  );
};

// ============================================================================
// 17. Ch5: Two Parallel Current-Carrying Wires Lab (sim-ch5-wires)
// ============================================================================
export const SimCh5Wires: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [i1, setI1] = useState(6);
  const [i2, setI2] = useState(4);
  const [dir1, setDir1] = useState<1 | -1>(1); // +1 = UP, -1 = DOWN
  const [dir2, setDir2] = useState<1 | -1>(1);
  const [distCm, setDistCm] = useState(6);

  const bendRef = useRef(0);
  const flow1Ref = useRef(0);
  const flow2Ref = useRef(0);

  const sameDir = dir1 === dir2;
  const distM = distCm / 100;
  // F/L = (μ0 I1 I2) / (2π d) = 2e-7 * I1 * I2 / d
  const forcePerLenMicroN = ((2e-7 * i1 * i2) / distM) * 1e6;

  // Neutral point (B_net = 0) measured relative to Wire 1 (x=0 is Wire 1, x=distCm is Wire 2)
  let neutralText = '';
  let neutralCoordCm: number | null = null;
  if (sameDir) {
    neutralCoordCm = (i1 / (i1 + i2)) * distCm;
    neutralText = `نێوانیان: ${neutralCoordCm.toFixed(2)}cm لە تەلی ١`;
  } else if (i1 === i2) {
    neutralCoordCm = null;
    neutralText = 'نییە (I₁ = I₂ و پێچەوانەن)';
  } else if (i1 < i2) {
    const xLeft = (i1 / (i2 - i1)) * distCm;
    neutralCoordCm = -xLeft;
    neutralText = `دەرەوە لای I₁: ${xLeft.toFixed(2)} cm`;
  } else {
    const xRight = (i2 / (i1 - i2)) * distCm;
    neutralCoordCm = distCm + xRight;
    neutralText = `دەرەوە لای I₂: ${xRight.toFixed(2)} cm`;
  }

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const targetBend = (sameDir ? 1 : -1) * Math.min(34, 6 + forcePerLenMicroN * 0.085);
      bendRef.current += (targetBend - bendRef.current) * Math.min(1, dt * 8);
      flow1Ref.current = (flow1Ref.current + dir1 * i1 * 18 * dt) % 36;
      flow2Ref.current = (flow2Ref.current + dir2 * i2 * 18 * dt) % 36;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d')!;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';

        const centerX = 212;
        const gapPx = 76 + ((distCm - 2) / 10) * 136;
        const x1 = centerX - gapPx / 2;
        const x2 = centerX + gapPx / 2;
        const topY = 42;
        const botY = 296;
        const midY = (topY + botY) / 2;
        const bend = bendRef.current;

        // Background field symbols (between wires & outside)
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = 'rgba(148,163,184,0.22)';
        const midSym1 = dir1 > 0 ? '×' : '⊙';
        const midSym2 = dir2 > 0 ? '⊙' : '×';
        for (let gy = 82; gy <= 260; gy += 56) {
          ctx.fillText(dir1 > 0 ? '⊙' : '×', x1 - 36, gy);
          ctx.fillText(midSym1, centerX - 18, gy);
          ctx.fillText(midSym2, centerX + 6, gy);
          ctx.fillText(dir2 > 0 ? '×' : '⊙', x2 + 24, gy);
        }

        // Distance ruler
        ctx.strokeStyle = 'rgba(56,189,248,0.5)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, 316);
        ctx.lineTo(x2, 316);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`d = ${distCm.toFixed(1)} cm`, centerX, 332);

        // Helper to draw curved wire + flowing current charges
        const drawWire = (wx: number, ctrlDx: number, color: string, flowOffset: number, label: string, dir: 1 | -1) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(wx, topY);
          ctx.quadraticCurveTo(wx + ctrlDx, midY, wx, botY);
          ctx.stroke();

          // End clamps
          ctx.fillStyle = '#64748b';
          ctx.fillRect(wx - 9, topY - 8, 18, 10);
          ctx.fillRect(wx - 9, botY - 2, 18, 10);

          // Flowing current dots along Bezier curve
          ctx.fillStyle = '#ffffff';
          const count = 7;
          for (let k = 0; k < count; k++) {
            let t = (k / count - flowOffset / 252) % 1;
            if (t < 0) t += 1;
            const omt = 1 - t;
            const qx = omt * omt * wx + 2 * omt * t * (wx + ctrlDx) + t * t * wx;
            const qy = omt * omt * topY + 2 * omt * t * midY + t * t * botY;
            ctx.beginPath();
            ctx.arc(qx, qy, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Label
          ctx.fillStyle = color;
          ctx.font = 'bold 13px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${label} ${dir > 0 ? '↑' : '↓'}`, wx, 24);
        };

        drawWire(x1, bend, '#38bdf8', flow1Ref.current, `I₁=${i1}A`, dir1);
        drawWire(x2, -bend, '#fbbf24', flow2Ref.current, `I₂=${i2}A`, dir2);

        // Force arrows on both wires (attraction vs repulsion)
        const midX1 = x1 + bend * 0.5;
        const midX2 = x2 - bend * 0.5;
        const arrowDir = sameDir ? 1 : -1;
        const arrowLen = Math.min(46, 18 + forcePerLenMicroN * 0.09);
        drawArrow(ctx, midX1, midY, midX1 + arrowDir * arrowLen, midY, '#fb7185', 3.5);
        drawArrow(ctx, midX2, midY, midX2 - arrowDir * arrowLen, midY, '#fb7185', 3.5);

        // Live Neutral Point Marker (B_net = 0)
        if (neutralCoordCm !== null) {
          const rawNx = x1 + (neutralCoordCm / distCm) * gapPx;
          const clampedNx = Math.max(24, Math.min(396, rawNx));
          const isClamped = Math.abs(rawNx - clampedNx) > 2;

          // Vertical dashed neutral line
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(clampedNx, 56);
          ctx.lineTo(clampedNx, 286);
          ctx.stroke();
          ctx.restore();

          // Glowing marker dot
          ctx.beginPath();
          ctx.arc(clampedNx, midY - 46, 9, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(clampedNx, midY - 46, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#34d399';
          ctx.fill();

          ctx.fillStyle = '#34d399';
          ctx.font = 'bold 11.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(isClamped ? (rawNx < 24 ? '← B=0' : 'B=0 →') : 'B=0', clampedNx, midY - 62);
        }

        // Right Telemetry HUD
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#13223d';
        ctx.fillRect(422, 18, 202, 304);
        ctx.strokeStyle = 'rgba(251,113,133,0.4)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(422, 18, 202, 304);

        ctx.font = 'bold 12.5px TajawalLocal, sans-serif';
        ctx.fillStyle = sameDir ? '#34d399' : '#fb7185';
        ctx.fillText(sameDir ? 'هێز: ڕاکێشان (هاوئاراستە)' : 'هێز: دوورخستنەوە (پێچەوانە)', 434, 48);

        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`F/L = ${forcePerLenMicroN.toFixed(1)} μN/m`, 434, 86);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`I₁ = ${i1} A (${dir1 > 0 ? '↑' : '↓'})`, 434, 118);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`I₂ = ${i2} A (${dir2 > 0 ? '↑' : '↓'})`, 434, 146);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`d  = ${distCm.toFixed(1)} cm`, 434, 174);

        ctx.font = 'bold 12px TajawalLocal, sans-serif';
        ctx.fillStyle = '#34d399';
        ctx.fillText('خاڵی بێلایەن (B_net = 0):', 434, 214);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11.5px TajawalLocal, sans-serif';
        ctx.fillText(neutralText, 434, 238);

        ctx.fillStyle = '#94a3b8';
        ctx.fillText('یاسای گشتی:', 434, 276);
        ctx.fillText('F/L = (μ₀ I₁ I₂) / (2π d)', 434, 298);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [i1, i2, dir1, dir2, distCm, sameDir, forcePerLenMicroN, neutralCoordCm, neutralText]);

  return (
    <div>
      <canvas
        dir="ltr"
        ref={canvasRef}
        width={640}
        height={340}
        style={{ width: '100%', borderRadius: 14, display: 'block' }}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setDir1((d) => (d > 0 ? -1 : 1))}>
          <ArrowUpDown size={14} /> تەلی ١: {dir1 > 0 ? 'سەرەوە ↑' : 'خوارەوە ↓'}
        </button>
        <button className="btn btn-gold" onClick={() => setDir2((d) => (d > 0 ? -1 : 1))}>
          <ArrowUpDown size={14} /> تەلی ٢: {dir2 > 0 ? 'سەرەوە ↑' : 'خوارەوە ↓'}
        </button>
        <label>
          I₁: <b>{i1} A</b>
          <input type="range" min={1} max={12} step={1} value={i1} onChange={(e) => setI1(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          I₂: <b>{i2} A</b>
          <input type="range" min={1} max={12} step={1} value={i2} onChange={(e) => setI2(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          دووری d: <b>{distCm.toFixed(1)} cm</b>
          <input type="range" min={2} max={12} step={0.5} value={distCm} onChange={(e) => setDistCm(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
      </div>
    </div>
  );
};

// ============================================================================
// 18. Ch6: Transformer & Power Grid Transmission Lab (sim-ch6-transformer)
// ============================================================================
export const SimCh6Transformer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [v1, setV1] = useState(220); // V
  const [n1, setN1] = useState(200); // turns
  const [n2, setN2] = useState(800); // turns
  const [lineR, setLineR] = useState(8); // Ohm
  const [running, setRunning] = useState(true);

  const phaseRef = useRef(0);

  // Power station sends P_in = 10 kW through transmission line of resistance R
  const P_IN = 10000; // W (10 kW)
  const v2 = v1 * (n2 / n1);
  const i1 = P_IN / v1;
  const i2 = P_IN / v2;
  const rawLoss = i2 * i2 * lineR;
  const pLoss = Math.min(P_IN, rawLoss);
  const pDelivered = Math.max(0, P_IN - pLoss);
  const efficiency = (pDelivered / P_IN) * 100;
  const transformerKind = n2 > n1 ? 'بەرزکەرەوە (Step-Up)' : n2 < n1 ? 'نزمکەرەوە (Step-Down)' : 'جیاکەرەوە (1:1)';

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (running) {
        phaseRef.current += dt * 4.2;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d')!;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(0, 0, w, h);
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';

        const ph = phaseRef.current;
        const fluxSin = Math.sin(ph);

        // AC Source on left
        ctx.beginPath();
        ctx.arc(46, 155, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#13223d';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Sine icon inside AC source
        ctx.beginPath();
        for (let sx = -12; sx <= 12; sx++) {
          const sy = Math.sin((sx / 12) * Math.PI + ph) * 6;
          if (sx === -12) ctx.moveTo(46 + sx, 155 + sy);
          else ctx.lineTo(46 + sx, 155 + sy);
        }
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`V₁=${v1}V`, 46, 194);
        ctx.fillText('AC 10kW', 46, 210);

        // Iron Core (laminated frame)
        const coreX = 112;
        const coreY = 70;
        const coreW = 148;
        const coreH = 170;
        const legW = 28;

        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.fillRect(coreX, coreY, coreW, coreH);
        ctx.strokeRect(coreX, coreY, coreW, coreH);
        // Inner hollow window
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(coreX + legW, coreY + legW, coreW - legW * 2, coreH - legW * 2);
        ctx.strokeRect(coreX + legW, coreY + legW, coreW - legW * 2, coreH - legW * 2);

        // Animated AC Magnetic Flux Path inside Core
        const fx1 = coreX + legW / 2;
        const fy1 = coreY + legW / 2;
        const fw = coreW - legW;
        const fh = coreH - legW;
        ctx.save();
        ctx.strokeStyle = fluxSin >= 0 ? `rgba(56, 189, 248, ${0.35 + 0.6 * Math.abs(fluxSin)})` : `rgba(251, 191, 36, ${0.35 + 0.6 * Math.abs(fluxSin)})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 7]);
        ctx.lineDashOffset = -ph * 18;
        ctx.strokeRect(fx1, fy1, fw, fh);
        ctx.restore();

        // Flux direction arrow on top core leg
        const fluxArrowDir = fluxSin >= 0 ? 1 : -1;
        drawArrow(
          ctx,
          coreX + coreW / 2 - fluxArrowDir * 14,
          fy1,
          coreX + coreW / 2 + fluxArrowDir * 16,
          fy1,
          fluxSin >= 0 ? '#38bdf8' : '#fbbf24',
          2.8
        );

        // Primary Coil Windings (left leg)
        const pTurnsDraw = Math.max(4, Math.min(12, Math.round(n1 / 90)));
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        for (let k = 0; k < pTurnsDraw; k++) {
          const wy = coreY + 36 + (k * 98) / Math.max(1, pTurnsDraw - 1);
          ctx.beginPath();
          ctx.moveTo(coreX - 8, wy - 3);
          ctx.lineTo(coreX + legW + 6, wy + 3);
          ctx.stroke();
        }
        // Connect AC source to Primary
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(46, 133);
        ctx.lineTo(46, coreY + 33);
        ctx.lineTo(coreX - 8, coreY + 33);
        ctx.moveTo(46, 177);
        ctx.lineTo(46, coreY + 137);
        ctx.lineTo(coreX - 8, coreY + 137);
        ctx.stroke();

        // Secondary Coil Windings (right leg)
        const sTurnsDraw = Math.max(4, Math.min(16, Math.round(n2 / 120)));
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        for (let k = 0; k < sTurnsDraw; k++) {
          const wy = coreY + 34 + (k * 102) / Math.max(1, sTurnsDraw - 1);
          ctx.beginPath();
          ctx.moveTo(coreX + coreW - legW - 6, wy - 3);
          ctx.lineTo(coreX + coreW + 8, wy + 3);
          ctx.stroke();
        }

        // Core coil turn labels
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`N₁=${n1}`, coreX + 14, coreY - 10);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`N₂=${n2}`, coreX + coreW - 14, coreY - 10);

        // Transmission Lines (from Secondary to City Bulb Load)
        const lossRatio = pLoss / P_IN;
        const lineColor = lossRatio > 0.45 ? '#fb7185' : lossRatio > 0.15 ? '#fb923c' : '#34d399';
        const lineStartX = coreX + coreW + 8;
        const loadX = 374;
        const topLineY = coreY + 34;
        const botLineY = coreY + 136;

        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lineStartX, topLineY);
        ctx.lineTo(loadX, topLineY);
        ctx.lineTo(loadX, botLineY);
        ctx.lineTo(lineStartX, botLineY);
        ctx.stroke();

        // Resistor zigzag on top transmission line (R_line)
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(290, topLineY - 9, 54, 18);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(290, topLineY);
        for (let k = 0; k < 6; k++) {
          ctx.lineTo(295 + k * 8.5, topLineY + (k % 2 === 0 ? -7 : 7));
        }
        ctx.lineTo(344, topLineY);
        ctx.stroke();
        ctx.fillStyle = lineColor;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillText(`R=${lineR}Ω`, 317, topLineY - 14);

        // Animated heat waves above transmission line if significant loss
        if (lossRatio > 0.08) {
          ctx.strokeStyle = `rgba(251, 113, 133, ${Math.min(0.95, lossRatio * 1.4)})`;
          ctx.lineWidth = 2;
          for (let hIdx = 0; hIdx < 3; hIdx++) {
            const hx = 298 + hIdx * 18;
            const lift = ((ph * 10 + hIdx * 7) % 18);
            ctx.beginPath();
            ctx.moveTo(hx, topLineY - 26 - lift);
            ctx.quadraticCurveTo(hx + 5, topLineY - 32 - lift, hx, topLineY - 38 - lift);
            ctx.stroke();
          }
        }

        // Glowing Load Bulb on right
        const bulbY = (topLineY + botLineY) / 2;
        const glowAlpha = Math.max(0.08, efficiency / 100);
        const grad = ctx.createRadialGradient(loadX, bulbY, 4, loadX, bulbY, 34);
        grad.addColorStop(0, `rgba(251, 191, 36, ${glowAlpha})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(loadX, bulbY, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(loadX, bulbY, 17, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.15 + 0.85 * glowAlpha})`;
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#090e1a';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillText(`${Math.round(efficiency)}%`, loadX, bulbY + 4);

        // Bottom Efficiency Bar
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 12px TajawalLocal, sans-serif';
        ctx.fillText(`چوستی گواستنەوەی وزە (η): ${efficiency.toFixed(1)}%`, 36, 276);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(36, 286, 355, 16);
        ctx.fillStyle = efficiency >= 85 ? '#34d399' : efficiency >= 50 ? '#fbbf24' : '#fb7185';
        ctx.fillRect(36, 286, 355 * (efficiency / 100), 16);
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.strokeRect(36, 286, 355, 16);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11.5px TajawalLocal, sans-serif';
        ctx.fillText('بەرزکردنەوەی V₂ ← تەزوو I₂ کەم دەکات ← بەفیڕۆچوون I²R زۆر کەم دەبێت!', 36, 323);

        // Right Telemetry HUD
        ctx.fillStyle = '#13223d';
        ctx.fillRect(422, 18, 202, 304);
        ctx.strokeStyle = 'rgba(167,139,250,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(422, 18, 202, 304);

        ctx.font = 'bold 13.5px TajawalLocal, sans-serif';
        ctx.fillStyle = n2 > n1 ? '#34d399' : n2 < n1 ? '#fb7185' : '#38bdf8';
        ctx.fillText(transformerKind, 434, 46);

        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`V₂ = ${v2.toFixed(0)} V`, 434, 82);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`I₁ = ${i1.toFixed(2)} A`, 434, 112);
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(`I₂ = ${i2.toFixed(2)} A`, 434, 142);
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`P_loss = ${pLoss.toFixed(0)} W`, 434, 178);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`P_out  = ${pDelivered.toFixed(0)} W`, 434, 208);
        ctx.fillStyle = efficiency >= 85 ? '#34d399' : '#fbbf24';
        ctx.fillText(`η = ${efficiency.toFixed(1)} %`, 434, 242);

        ctx.font = '11.5px Consolas, monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('V₂/V₁ = N₂/N₁ = I₁/I₂', 434, 278);
        ctx.fillText('P_loss = I₂² · R', 434, 300);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [v1, n1, n2, lineR, running, v2, i1, i2, pLoss, pDelivered, efficiency, transformerKind]);

  return (
    <div>
      <canvas
        dir="ltr"
        ref={canvasRef}
        width={640}
        height={340}
        style={{ width: '100%', borderRadius: 14, display: 'block' }}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12, fontSize: 13 }}>
        <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running ? 'وەستان' : 'بەردەوامبوون'}
        </button>
        <label>
          ڤۆڵتییەی V₁: <b>{v1} V</b>
          <input type="range" min={100} max={1000} step={20} value={v1} onChange={(e) => setV1(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          پێچەکانی N₁: <b>{n1}</b>
          <input type="range" min={100} max={1000} step={50} value={n1} onChange={(e) => setN1(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          پێچەکانی N₂: <b>{n2}</b>
          <input type="range" min={100} max={2000} step={50} value={n2} onChange={(e) => setN2(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
        <label>
          بەرگری هێڵ R: <b>{lineR} Ω</b>
          <input type="range" min={1} max={30} step={1} value={lineR} onChange={(e) => setLineR(+e.target.value)} style={{ marginRight: 6 }} />
        </label>
      </div>
    </div>
  );
};
