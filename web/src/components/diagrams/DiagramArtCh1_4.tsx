import React from 'react';

interface ArtProps {
  id: string;
  hideLabels?: boolean;
}

const L = (text: string, hide?: boolean) => (hide ? '؟' : text);

export const DiagramArtCh1_4: React.FC<ArtProps> = ({ id, hideLabels = false }) => {
  switch (id) {
    case 'fig1-4':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="arrSky" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
            <marker id="arrGold" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Disk */}
          <circle cx="290" cy="185" r="122" fill="#13223d" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="290" cy="185" r="5" fill="#fbbf24" />
          {/* Reference Line */}
          <line x1="290" y1="185" x2="475" y2="185" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5 5" />
          <text x="485" y="190" fill="#cbd5e1" fontSize="14" fontFamily="TajawalLocal">{L('هێڵی دەستپێک (θ=0)', hideLabels)}</text>
          {/* Radius 1 (theta1 = 22 deg) */}
          <line x1="290" y1="185" x2="403" y2="139" stroke="#60a5fa" strokeWidth="2.5" />
          <circle cx="403" cy="139" r="6" fill="#60a5fa" />
          {/* Radius 2 (theta2 = 68 deg) */}
          <line x1="290" y1="185" x2="336" y2="72" stroke="#34d399" strokeWidth="2.5" />
          <circle cx="336" cy="72" r="6" fill="#34d399" />
          {/* Arc delta s */}
          <path d="M 403 139 A 122 122 0 0 0 336 72" fill="none" stroke="#fbbf24" strokeWidth="5" markerEnd="url(#arrGold)" />
          <text x="388" y="88" fill="#fbbf24" fontSize="16" fontWeight="700">{L('Δs', hideLabels)}</text>
          {/* Angle arcs */}
          <path d="M 340 185 A 50 50 0 0 0 336 166" fill="none" stroke="#60a5fa" strokeWidth="2" />
          <text x="348" y="176" fill="#93c5fd" fontSize="13">{L('θ₁', hideLabels)}</text>
          <path d="M 366 154 A 82 82 0 0 0 321 109" fill="none" stroke="#34d399" strokeWidth="2.5" />
          <text x="344" y="130" fill="#34d399" fontSize="15" fontWeight="700">{L('Δθ = θ₂ - θ₁', hideLabels)}</text>
          <text x="292" y="128" fill="#e2e8f0" fontSize="14">{L('r', hideLabels)}</text>
          {/* Direction badge */}
          <path d="M 120 120 A 55 55 0 0 0 100 180" fill="none" stroke="#34d399" strokeWidth="2.5" markerEnd="url(#arrSky)" />
          <text x="48" y="110" fill="#34d399" fontSize="13" fontFamily="TajawalLocal">{L('پێچەوانەی کاتژمێر (+)', hideLabels)}</text>
          <rect x="440" y="25" width="180" height="72" rx="10" fill="#162542" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="530" y="54" textAnchor="middle" fill="#38bdf8" fontSize="15" fontWeight="700">{L('Δθ = Δs / r', hideLabels)}</text>
          <text x="530" y="78" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('1 rev = 2π rad = 360°', hideLabels)}</text>
        </svg>
      );

    case 'fig1-6':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="arrV1" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="#fb7185" />
            </marker>
            <marker id="arrV2" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="#34d399" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Rotating disk */}
          <circle cx="260" cy="175" r="130" fill="#13223d" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="260" cy="175" r="70" fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 5" />
          <circle cx="260" cy="175" r="6" fill="#fbbf24" />
          {/* Radius line to B and A */}
          <line x1="260" y1="175" x2="365" y2="98" stroke="#94a3b8" strokeWidth="2" />
          {/* Point B */}
          <circle cx="316" cy="134" r="7" fill="#34d399" />
          <text x="325" y="148" fill="#34d399" fontSize="15" fontWeight="700">{L('B (r_B)', hideLabels)}</text>
          {/* v_B shorter tangent vector */}
          <line x1="316" y1="134" x2="288" y2="96" stroke="#34d399" strokeWidth="3" markerEnd="url(#arrV2)" />
          <text x="266" y="96" fill="#34d399" fontSize="14" fontWeight="700">{L('v_B', hideLabels)}</text>
          {/* Point A */}
          <circle cx="365" cy="98" r="8" fill="#fb7185" />
          <text x="378" y="106" fill="#fb7185" fontSize="15" fontWeight="700">{L('A (r_A)', hideLabels)}</text>
          {/* v_A longer tangent vector */}
          <line x1="365" y1="98" x2="313" y2="28" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#arrV1)" />
          <text x="292" y="34" fill="#fb7185" fontSize="15" fontWeight="700">{L('v_A > v_B', hideLabels)}</text>
          {/* Omega curved arrow */}
          <path d="M 190 100 A 90 90 0 0 0 175 180" fill="none" stroke="#fbbf24" strokeWidth="3" markerEnd="url(#arrV2)" />
          <text x="150" y="145" fill="#fbbf24" fontSize="17" fontWeight="700">{L('ω', hideLabels)}</text>
          {/* Comparison box */}
          <rect x="425" y="45" width="195" height="245" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.35" />
          <text x="522" y="76" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('هاوبەشن (یەکسانن)', hideLabels)}</text>
          <text x="522" y="104" textAnchor="middle" fill="#e2e8f0" fontSize="14">{L('ω_A = ω_B', hideLabels)}</text>
          <text x="522" y="128" textAnchor="middle" fill="#e2e8f0" fontSize="14">{L('Δθ_A = Δθ_B , α_A = α_B', hideLabels)}</text>
          <line x1="445" y1="150" x2="600" y2="150" stroke="#334155" />
          <text x="522" y="180" textAnchor="middle" fill="#fb7185" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('جیاوازن (A گەورەترە)', hideLabels)}</text>
          <text x="522" y="208" textAnchor="middle" fill="#fca5a5" fontSize="14">{L('v_A > v_B', hideLabels)}</text>
          <text x="522" y="232" textAnchor="middle" fill="#fca5a5" fontSize="14">{L('a_t(A) > a_t(B)', hideLabels)}</text>
          <text x="522" y="256" textAnchor="middle" fill="#fca5a5" fontSize="14">{L('a_c(A) > a_c(B)', hideLabels)}</text>
          <text x="522" y="278" textAnchor="middle" fill="#fbbf24" fontSize="13">{L('v_A/r_A = v_B/r_B', hideLabels)}</text>
        </svg>
      );

    case 'fig1-9':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="aRed" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
            <marker id="aCyan" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Circle */}
          <path d="M 80 180 A 130 130 0 0 1 320 180" fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="200" cy="240" r="5" fill="#fbbf24" />
          <text x="195" y="262" fill="#fbbf24" fontSize="13" fontFamily="TajawalLocal">{L('چەقی بازنە', hideLabels)}</text>
          {/* Radii */}
          <line x1="200" y1="240" x2="128" y2="132" stroke="#64748b" strokeWidth="1.8" />
          <line x1="200" y1="240" x2="272" y2="132" stroke="#64748b" strokeWidth="1.8" />
          {/* A and B */}
          <circle cx="128" cy="132" r="6" fill="#38bdf8" />
          <circle cx="272" cy="132" r="6" fill="#38bdf8" />
          <text x="108" y="145" fill="#cbd5e1" fontSize="14">A</text>
          <text x="282" y="145" fill="#cbd5e1" fontSize="14">B</text>
          {/* Tangents v1, v2 */}
          <line x1="128" y1="132" x2="195" y2="85" stroke="#fb7185" strokeWidth="3" markerEnd="url(#aRed)" />
          <text x="148" y="95" fill="#fb7185" fontSize="15" fontWeight="700">{L('vᵢ', hideLabels)}</text>
          <line x1="272" y1="132" x2="340" y2="178" stroke="#fb7185" strokeWidth="3" markerEnd="url(#aRed)" />
          <text x="322" y="145" fill="#fb7185" fontSize="15" fontWeight="700">{L('v_f', hideLabels)}</text>
          {/* ac pointing to center */}
          <line x1="200" y1="110" x2="200" y2="190" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#aCyan)" />
          <text x="210" y="165" fill="#38bdf8" fontSize="15" fontWeight="700">{L('a_c', hideLabels)}</text>
          {/* Right: Vector triangle */}
          <rect x="385" y="45" width="225" height="245" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.3" />
          <text x="497" y="75" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('سێگۆشەی گۆڕانی خێرایی', hideLabels)}</text>
          <line x1="430" y1="160" x2="540" y2="115" stroke="#fb7185" strokeWidth="3" markerEnd="url(#aRed)" />
          <text x="475" y="125" fill="#fb7185" fontSize="14">{L('vᵢ', hideLabels)}</text>
          <line x1="430" y1="160" x2="540" y2="205" stroke="#fb7185" strokeWidth="3" markerEnd="url(#aRed)" />
          <text x="475" y="205" fill="#fb7185" fontSize="14">{L('v_f', hideLabels)}</text>
          <line x1="542" y1="120" x2="542" y2="200" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#aCyan)" />
          <text x="556" y="165" fill="#38bdf8" fontSize="14" fontWeight="700">{L('Δv', hideLabels)}</text>
          <text x="497" y="250" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="700">{L('a_c = v_t² / r = rω²', hideLabels)}</text>
          <text x="497" y="274" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('گۆشەی نێوان a_c و v_t = 90°', hideLabels)}</text>
        </svg>
      );

    case 'fig1-10':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="mGold" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="#fbbf24" />
            </marker>
            <marker id="mGreen" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="#34d399" />
            </marker>
            <marker id="mBlue" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="#38bdf8" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          <circle cx="240" cy="200" r="120" fill="#13223d" stroke="#334155" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="240" cy="200" r="5" fill="#94a3b8" />
          {/* Object at top of circle */}
          <circle cx="240" cy="80" r="10" fill="#fbbf24" />
          {/* a_t horizontal right */}
          <line x1="240" y1="80" x2="365" y2="80" stroke="#34d399" strokeWidth="3.5" markerEnd="url(#mGreen)" />
          <text x="315" y="66" fill="#34d399" fontSize="15" fontWeight="700">{L('a_t = rα', hideLabels)}</text>
          {/* a_c down to center */}
          <line x1="240" y1="80" x2="240" y2="188" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#mBlue)" />
          <text x="155" y="142" fill="#38bdf8" fontSize="15" fontWeight="700">{L('a_c = v²/r', hideLabels)}</text>
          {/* Dashed rectangle */}
          <line x1="365" y1="80" x2="365" y2="188" stroke="#64748b" strokeDasharray="4 4" />
          <line x1="240" y1="188" x2="365" y2="188" stroke="#64748b" strokeDasharray="4 4" />
          {/* Resultant a_total */}
          <line x1="240" y1="80" x2="360" y2="184" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#mGold)" />
          <text x="312" y="138" fill="#fbbf24" fontSize="16" fontWeight="700">{L('a_total', hideLabels)}</text>
          {/* Angle theta */}
          <path d="M 285 80 A 45 45 0 0 1 276 111" fill="none" stroke="#fb7185" strokeWidth="2" />
          <text x="292" y="102" fill="#fb7185" fontSize="14">{L('θ', hideLabels)}</text>
          {/* Info box */}
          <rect x="420" y="55" width="200" height="225" rx="14" fill="#13223d" stroke="#fbbf24" strokeOpacity="0.4" />
          <text x="520" y="90" textAnchor="middle" fill="#fbbf24" fontSize="15" fontWeight="700">{L('a = √(a_t² + a_c²)', hideLabels)}</text>
          <text x="520" y="128" textAnchor="middle" fill="#34d399" fontSize="14">{L('tan θ = a_c / a_t', hideLabels)}</text>
          <line x1="440" y1="150" x2="600" y2="150" stroke="#334155" />
          <text x="520" y="182" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontFamily="TajawalLocal">{L('خێرایی بڕنەگۆڕ:', hideLabels)}</text>
          <text x="520" y="208" textAnchor="middle" fill="#38bdf8" fontSize="14">{L('a_t = 0  ⇒  a = a_c', hideLabels)}</text>
          <text x="520" y="248" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('چەقەهێز: F_c = m·a_c', hideLabels)}</text>
        </svg>
      );

    case 'fig2-2':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="tArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {[
            { x: 35, title: 'گەورەترین زەبر (90°)', sub: 'τ = F·d', fx: 165, fy: 155, tx: 165, ty: 245, col: '#34d399' },
            { x: 235, title: 'زەبری کەمتر (θ < 90°)', sub: 'τ = F·d·sinθ', fx: 365, fy: 155, tx: 405, ty: 235, col: '#fbbf24' },
            { x: 435, title: 'زەبری سفر (0°)', sub: 'τ = 0', fx: 565, fy: 155, tx: 615, ty: 155, col: '#fb7185' },
          ].map((c, idx) => (
            <g key={idx}>
              <rect x={c.x} y="30" width="180" height="280" rx="14" fill="#13223d" stroke={c.col} strokeOpacity="0.4" />
              <text x={c.x + 90} y="60" textAnchor="middle" fill={c.col} fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L(c.title, hideLabels)}</text>
              {/* Hinge */}
              <circle cx={c.x + 30} cy="155" r="8" fill="#38bdf8" />
              {/* Door bar */}
              <rect x={c.x + 30} y="149" width="110" height="12" rx="4" fill="#475569" stroke="#cbd5e1" />
              {/* Force arrow */}
              <line x1={c.fx - 30} y1={c.fy} x2={c.tx - 30} y2={c.ty} stroke={c.col} strokeWidth="4" markerEnd="url(#tArr)" />
              <text x={c.x + 90} y="275" textAnchor="middle" fill="#e2e8f0" fontSize="15" fontWeight="700">{L(c.sub, hideLabels)}</text>
              <text x={c.x + 75} y="138" fill="#94a3b8" fontSize="12">{L('d', hideLabels)}</text>
            </g>
          ))}
        </svg>
      );

    case 'fig2-4':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="eqArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
            <marker id="eqRed" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
            <marker id="eqGrn" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#34d399" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Wall */}
          <rect x="75" y="40" width="24" height="260" fill="#334155" stroke="#64748b" />
          {/* Beam */}
          <rect x="99" y="205" width="380" height="16" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* Hinge */}
          <circle cx="99" cy="213" r="9" fill="#fbbf24" />
          {/* Rope */}
          <line x1="99" y1="70" x2="465" y2="205" stroke="#34d399" strokeWidth="3" />
          <line x1="465" y1="205" x2="395" y2="179" stroke="#34d399" strokeWidth="4" markerEnd="url(#eqGrn)" />
          <text x="360" y="160" fill="#34d399" fontSize="15" fontWeight="700">{L('F_T', hideLabels)}</text>
          <text x="415" y="198" fill="#cbd5e1" fontSize="13">{L('θ', hideLabels)}</text>
          {/* Weight of beam at center */}
          <line x1="289" y1="221" x2="289" y2="295" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#eqRed)" />
          <text x="300" y="280" fill="#fb7185" fontSize="14" fontWeight="700">{L('W_beam (L/2)', hideLabels)}</text>
          {/* Person weight */}
          <circle cx="215" cy="175" r="14" fill="#a78bfa" />
          <line x1="215" y1="221" x2="215" y2="295" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#eqRed)" />
          <text x="148" y="280" fill="#fca5a5" fontSize="14" fontWeight="700">{L('W_person', hideLabels)}</text>
          {/* Hinge reaction R */}
          <line x1="99" y1="213" x2="150" y2="165" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#eqArr)" />
          <text x="112" y="162" fill="#38bdf8" fontSize="15" fontWeight="700">{L('R', hideLabels)}</text>
          {/* Equations box */}
          <rect x="495" y="45" width="130" height="140" rx="12" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.35" />
          <text x="560" y="75" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="700">{L('Στ = 0', hideLabels)}</text>
          <text x="560" y="108" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="700">{L('ΣF_x = 0', hideLabels)}</text>
          <text x="560" y="140" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700">{L('ΣF_y = 0', hideLabels)}</text>
          <text x="560" y="170" textAnchor="middle" fill="#94a3b8" fontSize="11.5" fontFamily="TajawalLocal">{L('تەوەرە لە جومگە', hideLabels)}</text>
        </svg>
      );

    case 'fig2-table':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {[
            { x: 20, y: 18, name: 'ئەڵقە / لولەکی تەنک', f: 'I = MR²', shape: 'hoop', col: '#fb7185' },
            { x: 225, y: 18, name: 'پەپکە / لولەکی پتەو', f: 'I = ½ MR²', shape: 'disk', col: '#fbbf24' },
            { x: 430, y: 18, name: 'گۆی پتەو (خێراترین)', f: 'I = ⅖ MR²', shape: 'solidSphere', col: '#34d399' },
            { x: 20, y: 178, name: 'گۆی ناوبۆش', f: 'I = ⅔ MR²', shape: 'hollowSphere', col: '#fb923c' },
            { x: 225, y: 178, name: 'توڵ (چەق)', f: 'I = 1/12 ML²', shape: 'rodCenter', col: '#38bdf8' },
            { x: 430, y: 178, name: 'توڵ (کۆتایی)', f: 'I = ⅓ ML²', shape: 'rodEnd', col: '#a78bfa' },
          ].map((item, i) => (
            <g key={i}>
              <rect x={item.x} y={item.y} width="190" height="144" rx="12" fill="#13223d" stroke={item.col} strokeOpacity="0.45" />
              <text x={item.x + 95} y={item.y + 24} textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700" fontFamily="TajawalLocal">{L(item.name, hideLabels)}</text>
              {/* Draw shape */}
              {item.shape === 'hoop' && (
                <g>
                  <circle cx={item.x + 95} cy={item.y + 72} r="30" fill="none" stroke={item.col} strokeWidth="8" />
                  <circle cx={item.x + 95} cy={item.y + 72} r="3" fill="#fff" />
                </g>
              )}
              {item.shape === 'disk' && (
                <g>
                  <circle cx={item.x + 95} cy={item.y + 72} r="30" fill={item.col} fillOpacity="0.3" stroke={item.col} strokeWidth="3" />
                  <circle cx={item.x + 95} cy={item.y + 72} r="3" fill="#fff" />
                </g>
              )}
              {item.shape === 'solidSphere' && (
                <g>
                  <circle cx={item.x + 95} cy={item.y + 72} r="30" fill={item.col} fillOpacity="0.45" stroke={item.col} strokeWidth="2.5" />
                  <ellipse cx={item.x + 95} cy={item.y + 72} rx="30" ry="10" fill="none" stroke="#fff" strokeOpacity="0.5" />
                  <line x1={item.x + 95} y1={item.y + 34} x2={item.x + 95} y2={item.y + 110} stroke="#fff" strokeDasharray="3 3" />
                </g>
              )}
              {item.shape === 'hollowSphere' && (
                <g>
                  <circle cx={item.x + 95} cy={item.y + 72} r="30" fill="none" stroke={item.col} strokeWidth="5" />
                  <circle cx={item.x + 95} cy={item.y + 72} r="20" fill="none" stroke={item.col} strokeDasharray="4 3" />
                  <line x1={item.x + 95} y1={item.y + 34} x2={item.x + 95} y2={item.y + 110} stroke="#fff" strokeDasharray="3 3" />
                </g>
              )}
              {item.shape === 'rodCenter' && (
                <g>
                  <rect x={item.x + 35} y={item.y + 66} width="120" height="12" rx="4" fill={item.col} fillOpacity="0.5" stroke={item.col} />
                  <line x1={item.x + 95} y1={item.y + 42} x2={item.x + 95} y2={item.y + 102} stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="4 3" />
                </g>
              )}
              {item.shape === 'rodEnd' && (
                <g>
                  <rect x={item.x + 45} y={item.y + 66} width="115" height="12" rx="4" fill={item.col} fillOpacity="0.5" stroke={item.col} />
                  <line x1={item.x + 48} y1={item.y + 42} x2={item.x + 48} y2={item.y + 102} stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="4 3" />
                </g>
              )}
              <text x={item.x + 95} y={item.y + 130} textAnchor="middle" fill={item.col} fontSize="15" fontWeight="800">{L(item.f, hideLabels)}</text>
            </g>
          ))}
        </svg>
      );

    case 'fig2-pulley':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Ice skater angular momentum */}
          <rect x="20" y="25" width="290" height="290" rx="14" fill="#13223d" stroke="#a78bfa" strokeOpacity="0.4" />
          <text x="165" y="55" textAnchor="middle" fill="#a78bfa" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('پاراستنی گۆشەتەوژم (L = Iω)', hideLabels)}</text>
          {/* Skater 1 arms out */}
          <line x1="95" y1="85" x2="95" y2="235" stroke="#475569" strokeDasharray="4 4" />
          <circle cx="95" cy="112" r="12" fill="#38bdf8" />
          <line x1="95" y1="124" x2="95" y2="185" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
          <line x1="42" y1="142" x2="148" y2="142" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <text x="95" y="258" textAnchor="middle" fill="#93c5fd" fontSize="13">{L('I₁ گەورە ، ω₁ کەم', hideLabels)}</text>
          {/* Skater 2 arms in */}
          <line x1="235" y1="85" x2="235" y2="235" stroke="#475569" strokeDasharray="4 4" />
          <circle cx="235" cy="112" r="12" fill="#34d399" />
          <line x1="235" y1="124" x2="235" y2="185" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="235" cy="150" rx="22" ry="8" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
          <text x="235" y="258" textAnchor="middle" fill="#6ee7b7" fontSize="13">{L('I₂ کەم ، ω₂ زۆر', hideLabels)}</text>
          <text x="165" y="295" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="700">{L('L نەگۆڕە ، KE زیاد دەکات!', hideLabels)}</text>

          {/* Right: Pulley on incline */}
          <rect x="330" y="25" width="290" height="290" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="475" y="55" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('خلووکەی خاوەن بارستایی', hideLabels)}</text>
          <polygon points="365,255 565,255 565,120" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          {/* Pulley disk */}
          <circle cx="565" cy="112" r="24" fill="#0f172a" stroke="#fbbf24" strokeWidth="3.5" />
          <circle cx="565" cy="112" r="4" fill="#fbbf24" />
          {/* Rope & block */}
          <line x1="455" y1="175" x2="554" y2="92" stroke="#34d399" strokeWidth="2.5" />
          <rect x="422" y="168" width="44" height="30" rx="4" transform="rotate(-34 444 183)" fill="#38bdf8" fillOpacity="0.4" stroke="#38bdf8" strokeWidth="2" />
          <text x="475" y="288" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="700">{L('F_T·r = I·α = I·(a/r)', hideLabels)}</text>
        </svg>
      );

    case 'fig3-1':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="spArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Equilibrium vertical dashed line */}
          <line x1="330" y1="30" x2="330" y2="315" stroke="#34d399" strokeWidth="2" strokeDasharray="6 4" />
          <text x="330" y="22" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="700">{L('x = 0 (هاوسەنگی)', hideLabels)}</text>
          {/* Wall */}
          <rect x="45" y="45" width="18" height="260" fill="#334155" />

          {/* Row 1: Stretched (+A) */}
          <path d="M 63 85 L 110 85 L 125 65 L 155 105 L 185 65 L 215 105 L 245 65 L 275 105 L 305 65 L 335 105 L 365 85 L 430 85" fill="none" stroke="#94a3b8" strokeWidth="3" />
          <rect x="430" y="60" width="52" height="50" rx="8" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="456" y="90" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">m</text>
          <line x1="425" y1="85" x2="355" y2="85" stroke="#fb7185" strokeWidth="4" markerEnd="url(#spArr)" />
          <text x="515" y="80" fill="#fb7185" fontSize="13" fontFamily="TajawalLocal">{L('کشاوی +A', hideLabels)}</text>
          <text x="515" y="100" fill="#cbd5e1" fontSize="12">{L('F چەپ ، v = 0', hideLabels)}</text>

          {/* Row 2: Equilibrium (x=0) */}
          <path d="M 63 175 L 95 175 L 110 155 L 135 195 L 160 155 L 185 195 L 210 155 L 235 195 L 260 155 L 285 175 L 304 175" fill="none" stroke="#94a3b8" strokeWidth="3" />
          <rect x="304" y="150" width="52" height="50" rx="8" fill="#134e4a" stroke="#34d399" strokeWidth="2.5" />
          <text x="330" y="180" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">m</text>
          <text x="515" y="170" fill="#34d399" fontSize="13" fontFamily="TajawalLocal">{L('هاوسەنگی x = 0', hideLabels)}</text>
          <text x="515" y="190" fill="#cbd5e1" fontSize="12">{L('F = 0 , a = 0 , v_max', hideLabels)}</text>

          {/* Row 3: Compressed (-A) */}
          <path d="M 63 265 L 82 265 L 92 245 L 106 285 L 120 245 L 134 285 L 148 245 L 162 285 L 176 265 L 195 265" fill="none" stroke="#94a3b8" strokeWidth="3" />
          <rect x="195" y="240" width="52" height="50" rx="8" fill="#4c1d95" stroke="#a78bfa" strokeWidth="2.5" />
          <text x="221" y="270" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">m</text>
          <line x1="252" y1="265" x2="322" y2="265" stroke="#fb7185" strokeWidth="4" markerEnd="url(#spArr)" />
          <text x="515" y="260" fill="#a78bfa" fontSize="13" fontFamily="TajawalLocal">{L('پەستێنراوی -A', hideLabels)}</text>
          <text x="515" y="280" fill="#cbd5e1" fontSize="12">{L('F ڕاست ، v = 0', hideLabels)}</text>
        </svg>
      );

    case 'fig3-4':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="pArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Pendulum */}
          <line x1="60" y1="35" x2="260" y2="35" stroke="#64748b" strokeWidth="4" />
          <line x1="160" y1="35" x2="160" y2="245" stroke="#475569" strokeDasharray="5 4" />
          <line x1="160" y1="35" x2="92" y2="215" stroke="#cbd5e1" strokeWidth="2.5" />
          <circle cx="92" cy="215" r="18" fill="#38bdf8" />
          {/* Force vectors */}
          <line x1="92" y1="215" x2="92" y2="295" stroke="#fb7185" strokeWidth="3" markerEnd="url(#pArr)" />
          <text x="64" y="285" fill="#fb7185" fontSize="13">{L('mg', hideLabels)}</text>
          <line x1="92" y1="215" x2="152" y2="238" stroke="#34d399" strokeWidth="3.5" markerEnd="url(#pArr)" />
          <text x="148" y="256" fill="#34d399" fontSize="13.5" fontWeight="700">{L('mg·sinθ', hideLabels)}</text>
          <text x="135" y="105" fill="#fbbf24" fontSize="14">{L('θ', hideLabels)}</text>

          {/* Right: Energy Graph */}
          <rect x="295" y="30" width="320" height="280" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.35" />
          <text x="455" y="58" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('گۆڕانی وزە لە SHM (وێنەی ٣-٥)', hideLabels)}</text>
          {/* Axes */}
          <line x1="330" y1="265" x2="585" y2="265" stroke="#94a3b8" strokeWidth="2" />
          <line x1="455" y1="80" x2="455" y2="265" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Total ME line */}
          <line x1="340" y1="100" x2="570" y2="100" stroke="#fb7185" strokeWidth="3" />
          <text x="530" y="92" fill="#fb7185" fontSize="12.5" fontWeight="700">{L('ME (نەگۆڕ)', hideLabels)}</text>
          {/* PE parabola */}
          <path d="M 340 100 Q 455 430 570 100" fill="none" stroke="#fbbf24" strokeWidth="3" />
          <text x="355" y="145" fill="#fbbf24" fontSize="13" fontWeight="700">{L('PE', hideLabels)}</text>
          {/* KE inverted parabola */}
          <path d="M 340 265 Q 455 -65 570 265" fill="none" stroke="#34d399" strokeWidth="3" />
          <text x="462" y="128" fill="#34d399" fontSize="13" fontWeight="700">{L('KE', hideLabels)}</text>
          <text x="340" y="285" textAnchor="middle" fill="#cbd5e1" fontSize="12">-A</text>
          <text x="455" y="285" textAnchor="middle" fill="#34d399" fontSize="12">0</text>
          <text x="570" y="285" textAnchor="middle" fill="#cbd5e1" fontSize="12">+A</text>
        </svg>
      );

    case 'fig3-11':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Top: Transverse sine wave */}
          <line x1="50" y1="115" x2="590" y2="115" stroke="#475569" strokeWidth="1.5" />
          <path
            d="M 60 115 Q 115 25 170 115 T 280 115 T 390 115 T 500 115 T 580 115"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
          />
          {/* Amplitude arrow */}
          <line x1="115" y1="115" x2="115" y2="70" stroke="#fbbf24" strokeWidth="2.5" />
          <text x="122" y="96" fill="#fbbf24" fontSize="14" fontWeight="700">{L('A (فراوانی)', hideLabels)}</text>
          {/* Wavelength arrow between two crests */}
          <line x1="115" y1="45" x2="335" y2="45" stroke="#34d399" strokeWidth="2.5" />
          <line x1="115" y1="38" x2="115" y2="62" stroke="#34d399" />
          <line x1="335" y1="38" x2="335" y2="62" stroke="#34d399" />
          <text x="225" y="36" textAnchor="middle" fill="#34d399" fontSize="15" fontWeight="700">{L('λ (درێژی شەپۆل)', hideLabels)}</text>
          <text x="225" y="182" textAnchor="middle" fill="#fb7185" fontSize="13" fontFamily="TajawalLocal">{L('دۆڵ (شاشبوون)', hideLabels)}</text>
          <text x="335" y="64" textAnchor="middle" fill="#38bdf8" fontSize="13" fontFamily="TajawalLocal">{L('لوتکە (پەستان)', hideLabels)}</text>

          {/* Bottom: Longitudinal compression/rarefaction */}
          <rect x="60" y="220" width="520" height="72" rx="10" fill="#13223d" stroke="#334155" />
          {Array.from({ length: 52 }).map((_, i) => {
            const x = 70 + i * 9.8 + Math.sin(i * 0.56) * 5.2;
            return <line key={i} x1={x} y1="230" x2={x} y2="282" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.85" />;
          })}
          <text x="115" y="314" textAnchor="middle" fill="#34d399" fontSize="13" fontFamily="TajawalLocal">{L('پەستان (بەرزترین)', hideLabels)}</text>
          <text x="225" y="314" textAnchor="middle" fill="#fb7185" fontSize="13" fontFamily="TajawalLocal">{L('شاشبوون (نزمترین)', hideLabels)}</text>
          <text x="335" y="314" textAnchor="middle" fill="#34d399" fontSize="13" fontFamily="TajawalLocal">{L('پەستان', hideLabels)}</text>
        </svg>
      );

    case 'fig3-19':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Top-left: Fixed end */}
          <rect x="20" y="18" width="290" height="145" rx="12" fill="#13223d" stroke="#fb7185" strokeOpacity="0.4" />
          <text x="165" y="42" textAnchor="middle" fill="#fb7185" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('کۆتایی جێگیر: هەڵدەگەڕێتەوە', hideLabels)}</text>
          <line x1="45" y1="95" x2="270" y2="95" stroke="#64748b" strokeWidth="2" />
          <rect x="270" y="60" width="14" height="75" fill="#475569" />
          <path d="M 80 95 Q 110 50 140 95" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <path d="M 170 95 Q 200 140 230 95" fill="none" stroke="#fb7185" strokeWidth="3" strokeDasharray="5 3" />

          {/* Top-right: Free end */}
          <rect x="330" y="18" width="290" height="145" rx="12" fill="#13223d" stroke="#34d399" strokeOpacity="0.4" />
          <text x="475" y="42" textAnchor="middle" fill="#34d399" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('کۆتایی سەربەست: هەڵناگەڕێتەوە', hideLabels)}</text>
          <line x1="355" y1="95" x2="575" y2="95" stroke="#64748b" strokeWidth="2" />
          <line x1="578" y1="58" x2="578" y2="135" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="578" cy="95" r="7" fill="none" stroke="#34d399" strokeWidth="3" />
          <path d="M 385 95 Q 415 50 445 95" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <path d="M 475 95 Q 505 50 535 95" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="5 3" />

          {/* Bottom: Standing wave (n=3 loops, 4 nodes, 3 antinodes) */}
          <rect x="20" y="180" width="600" height="142" rx="12" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="320" y="205" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('شەپۆلی وەستاو: ٣ سک (A) و ٤ گرێ (N) — λ = 2L / 3', hideLabels)}</text>
          <line x1="65" y1="258" x2="575" y2="258" stroke="#475569" strokeDasharray="4 4" />
          <path d="M 65 258 Q 150 185 235 258 T 405 258 T 575 258" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <path d="M 65 258 Q 150 331 235 258 T 405 258 T 575 258" fill="none" stroke="#a78bfa" strokeWidth="3" strokeDasharray="5 4" />
          {[65, 235, 405, 575].map((nx, idx) => (
            <g key={idx}>
              <circle cx={nx} cy="258" r="6" fill="#fb7185" />
              <text x={nx} y="295" textAnchor="middle" fill="#fb7185" fontSize="13" fontWeight="700">{L('N', hideLabels)}</text>
            </g>
          ))}
          {[150, 320, 490].map((ax, idx) => (
            <text key={idx} x={ax} y="230" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="700">{L('A', hideLabels)}</text>
          ))}
        </svg>
      );

    case 'fig4-4':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="rayArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Spherical wavefronts */}
          <circle cx="170" cy="170" r="8" fill="#fb7185" />
          {[32, 64, 96, 128].map((r, i) => (
            <circle key={i} cx="170" cy="170" r={r} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
          ))}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={170 + 18 * Math.cos(rad)}
                y1={170 + 18 * Math.sin(rad)}
                x2={170 + 142 * Math.cos(rad)}
                y2={170 + 142 * Math.sin(rad)}
                stroke="#fbbf24"
                strokeWidth="1.8"
                markerEnd="url(#rayArr)"
              />
            );
          })}
          <text x="170" y="325" textAnchor="middle" fill="#38bdf8" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('بەرەی شەپۆلی گۆیی + تیشک (ستوونن)', hideLabels)}</text>

          {/* Right: Plane wave far away */}
          <rect x="380" y="55" width="225" height="230" rx="14" fill="#13223d" stroke="#34d399" strokeOpacity="0.4" />
          <text x="492" y="84" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('شەپۆلی تەخت (دوور لە سەرچاوە)', hideLabels)}</text>
          {[420, 465, 510, 555].map((x, i) => (
            <line key={i} x1={x} y1="108" x2={x} y2="245" stroke="#38bdf8" strokeWidth="3" />
          ))}
          {[140, 180, 220].map((y, i) => (
            <line key={i} x1="405" y1={y} x2="578" y2={y} stroke="#fbbf24" strokeWidth="2" markerEnd="url(#rayArr)" />
          ))}
          <text x="488" y="268" textAnchor="middle" fill="#cbd5e1" fontSize="13">{L('مەودای نێوان دوو بەرە = λ', hideLabels)}</text>
        </svg>
      );

    case 'fig4-7':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* 4 panels: stationary, subsonic, sonic, supersonic */}
          {[
            { x: 15, title: 'v_s = 0', sub: 'وەستاو', type: 0, col: '#94a3b8' },
            { x: 172, title: 'v_s < v', sub: 'ژێردەنگ (دۆپلەر)', type: 1, col: '#38bdf8' },
            { x: 329, title: 'v_s = v', sub: 'دیواری دەنگی', type: 2, col: '#fbbf24' },
            { x: 486, title: 'v_s > v', sub: 'قووچەکی ماخ', type: 3, col: '#fb7185' },
          ].map((p, idx) => (
            <g key={idx}>
              <rect x={p.x} y="30" width="144" height="278" rx="12" fill="#13223d" stroke={p.col} strokeOpacity="0.45" />
              <text x={p.x + 72} y="58" textAnchor="middle" fill={p.col} fontSize="14" fontWeight="800">{L(p.title, hideLabels)}</text>
              <text x={p.x + 72} y="80" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily="TajawalLocal">{L(p.sub, hideLabels)}</text>
              {p.type === 0 && [14, 28, 42, 56].map((r) => <circle key={r} cx={p.x + 72} cy="190" r={r} fill="none" stroke={p.col} strokeWidth="2" />)}
              {p.type === 1 && [0, 1, 2, 3].map((k) => <circle key={k} cx={p.x + 56 + k * 9} cy="190" r={54 - k * 13} fill="none" stroke={p.col} strokeWidth="2" />)}
              {p.type === 2 && [0, 1, 2, 3].map((k) => <circle key={k} cx={p.x + 56 + k * 14} cy="190" r={54 - k * 14} fill="none" stroke={p.col} strokeWidth="2" />)}
              {p.type === 3 && (
                <g>
                  {[0, 1, 2, 3].map((k) => <circle key={k} cx={p.x + 42 + k * 21} cy="190" r={40 - k * 11} fill="none" stroke={p.col} strokeWidth="1.8" />)}
                  <line x1={p.x + 126} y1="190" x2={p.x + 22} y2="132" stroke="#fbbf24" strokeWidth="2.5" />
                  <line x1={p.x + 126} y1="190" x2={p.x + 22} y2="248" stroke="#fbbf24" strokeWidth="2.5" />
                </g>
              )}
              <circle cx={p.x + (p.type === 0 ? 72 : p.type === 1 ? 86 : p.type === 2 ? 110 : 126)} cy="190" r="5" fill="#fbbf24" />
            </g>
          ))}
        </svg>
      );

    case 'fig4-9':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Axes */}
          <line x1="95" y1="45" x2="95" y2="285" stroke="#94a3b8" strokeWidth="2" />
          <line x1="95" y1="285" x2="590" y2="285" stroke="#94a3b8" strokeWidth="2" />
          {/* Threshold of pain */}
          <path d="M 110 72 Q 350 62 565 76" fill="none" stroke="#fb7185" strokeWidth="3.5" />
          <text x="340" y="55" textAnchor="middle" fill="#fb7185" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('سنووری ئازار (120 dB — 1.0 W/m²)', hideLabels)}</text>
          {/* Hearing zone fill */}
          <path d="M 120 135 Q 250 235 395 268 Q 475 262 560 115 L 560 76 Q 350 62 120 72 Z" fill="#38bdf8" fillOpacity="0.14" />
          {/* Speech & music bubble */}
          <ellipse cx="330" cy="165" rx="115" ry="44" fill="#34d399" fillOpacity="0.22" stroke="#34d399" strokeWidth="2" />
          <text x="330" y="170" textAnchor="middle" fill="#6ee7b7" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('ناوچەی مۆسیقا و قسەکردن', hideLabels)}</text>
          {/* Threshold of hearing curve */}
          <path d="M 120 135 Q 250 235 395 268 Q 475 262 560 115" fill="none" stroke="#fbbf24" strokeWidth="3.5" />
          <text x="395" y="255" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="700" fontFamily="TajawalLocal">{L('بەرزترین هەستیاری (1000-5000 Hz)', hideLabels)}</text>
          {/* Labels */}
          <text x="50" y="80" fill="#fb7185" fontSize="12">120 dB</text>
          <text x="50" y="175" fill="#94a3b8" fontSize="12">60 dB</text>
          <text x="50" y="275" fill="#fbbf24" fontSize="12">0 dB</text>
          <text x="125" y="305" fill="#cbd5e1" fontSize="12">20 Hz</text>
          <text x="275" y="305" fill="#cbd5e1" fontSize="12">500 Hz</text>
          <text x="400" y="305" fill="#fbbf24" fontSize="12" fontWeight="700">2000 Hz</text>
          <text x="545" y="305" fill="#cbd5e1" fontSize="12">20,000 Hz</text>
        </svg>
      );

    case 'fig4-12':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Open Pipe */}
          <rect x="18" y="20" width="295" height="300" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.45" />
          <text x="165" y="48" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('بۆڕی دوولا کراوە (n = 1, 2, 3...)', hideLabels)}</text>
          {[
            { y: 85, label: 'n=1 : λ₁ = 2L', n: 1 },
            { y: 168, label: 'n=2 : λ₂ = L', n: 2 },
            { y: 250, label: 'n=3 : λ₃ = 2L/3', n: 3 },
          ].map((h, idx) => (
            <g key={idx}>
              <line x1="45" y1={h.y} x2="215" y2={h.y} stroke="#94a3b8" strokeWidth="2.5" />
              <line x1="45" y1={h.y + 42} x2="215" y2={h.y + 42} stroke="#94a3b8" strokeWidth="2.5" />
              {/* Standing wave open-open (antinodes at ends) */}
              {h.n === 1 && (
                <>
                  <path d={`M 45 ${h.y + 6} Q 130 ${h.y + 21} 215 ${h.y + 36}`} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                  <path d={`M 45 ${h.y + 36} Q 130 ${h.y + 21} 215 ${h.y + 6}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              {h.n === 2 && (
                <>
                  <path d={`M 45 ${h.y + 6} Q 87 ${h.y + 21} 130 ${h.y + 36} Q 172 ${h.y + 21} 215 ${h.y + 6}`} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                  <path d={`M 45 ${h.y + 36} Q 87 ${h.y + 21} 130 ${h.y + 6} Q 172 ${h.y + 21} 215 ${h.y + 36}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              {h.n === 3 && (
                <>
                  <path d={`M 45 ${h.y + 6} L 73 ${h.y + 21} L 101 ${h.y + 36} L 130 ${h.y + 21} L 158 ${h.y + 6} L 186 ${h.y + 21} L 215 ${h.y + 36}`} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                  <path d={`M 45 ${h.y + 36} L 73 ${h.y + 21} L 101 ${h.y + 6} L 130 ${h.y + 21} L 158 ${h.y + 36} L 186 ${h.y + 21} L 215 ${h.y + 6}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              <text x="262" y={h.y + 26} textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">{L(h.label, hideLabels)}</text>
            </g>
          ))}

          {/* Right: Closed Pipe */}
          <rect x="327" y="20" width="295" height="300" rx="14" fill="#13223d" stroke="#fb923c" strokeOpacity="0.45" />
          <text x="475" y="48" textAnchor="middle" fill="#fb923c" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('بۆڕی یەک لا داخراو (n = 1, 3, 5...)', hideLabels)}</text>
          {[
            { y: 85, label: 'n=1 : λ₁ = 4L', n: 1 },
            { y: 168, label: 'n=3 : λ₃ = 4L/3', n: 3 },
            { y: 250, label: 'n=5 : λ₅ = 4L/5', n: 5 },
          ].map((h, idx) => (
            <g key={idx}>
              <line x1="355" y1={h.y} x2="525" y2={h.y} stroke="#94a3b8" strokeWidth="2.5" />
              <line x1="355" y1={h.y + 42} x2="525" y2={h.y + 42} stroke="#94a3b8" strokeWidth="2.5" />
              <line x1="355" y1={h.y} x2="355" y2={h.y + 42} stroke="#fb7185" strokeWidth="5" />
              {h.n === 1 && (
                <>
                  <path d={`M 355 ${h.y + 21} Q 440 ${h.y + 8} 525 ${h.y + 6}`} fill="none" stroke="#fb923c" strokeWidth="2.5" />
                  <path d={`M 355 ${h.y + 21} Q 440 ${h.y + 34} 525 ${h.y + 36}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              {h.n === 3 && (
                <>
                  <path d={`M 355 ${h.y + 21} Q 411 ${h.y - 4} 468 ${h.y + 21} Q 496 ${h.y + 34} 525 ${h.y + 36}`} fill="none" stroke="#fb923c" strokeWidth="2.5" />
                  <path d={`M 355 ${h.y + 21} Q 411 ${h.y + 46} 468 ${h.y + 21} Q 496 ${h.y + 8} 525 ${h.y + 6}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              {h.n === 5 && (
                <>
                  <path d={`M 355 ${h.y + 21} Q 389 ${h.y - 4} 423 ${h.y + 21} Q 457 ${h.y + 46} 491 ${h.y + 21} L 525 ${h.y + 6}`} fill="none" stroke="#fb923c" strokeWidth="2.5" />
                  <path d={`M 355 ${h.y + 21} Q 389 ${h.y + 46} 423 ${h.y + 21} Q 457 ${h.y - 4} 491 ${h.y + 21} L 525 ${h.y + 36}`} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                </>
              )}
              <text x="572" y={h.y + 26} textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">{L(h.label, hideLabels)}</text>
            </g>
          ))}
        </svg>
      );

    default:
      return null;
  }
};
