import React from 'react';

interface ArtProps {
  id: string;
  hideLabels?: boolean;
}

const L = (text: string, hide?: boolean) => (hide ? '؟' : text);

export const DiagramArtCh5_7: React.FC<ArtProps> = ({ id, hideLabels = false }) => {
  switch (id) {
    case 'fig5-3':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="magArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
            <marker id="curArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* 1. Straight wire */}
          <rect x="18" y="25" width="190" height="290" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="113" y="54" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('تەلی ڕاست', hideLabels)}</text>
          <line x1="113" y1="230" x2="113" y2="85" stroke="#fbbf24" strokeWidth="5" markerEnd="url(#curArr)" />
          <text x="128" y="102" fill="#fbbf24" fontSize="14" fontWeight="700">I</text>
          <ellipse cx="113" cy="165" rx="56" ry="20" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <ellipse cx="113" cy="165" rx="34" ry="12" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
          <text x="113" y="282" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700">{L('B = μ₀I / 2πd', hideLabels)}</text>

          {/* 2. Circular Loop */}
          <rect x="225" y="25" width="190" height="290" rx="14" fill="#13223d" stroke="#f472b6" strokeOpacity="0.4" />
          <text x="320" y="54" textAnchor="middle" fill="#f472b6" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('ئەڵقەی بازنەیی', hideLabels)}</text>
          <circle cx="320" cy="165" r="52" fill="none" stroke="#fbbf24" strokeWidth="5" />
          <circle cx="320" cy="165" r="14" fill="#0b1324" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="320" cy="165" r="4" fill="#38bdf8" />
          <text x="320" y="242" textAnchor="middle" fill="#38bdf8" fontSize="12.5" fontFamily="TajawalLocal">{L('I پێچەوانەی کاتژمێر ⇒ ⊙', hideLabels)}</text>
          <text x="320" y="282" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700">{L('B = μ₀NI / 2r', hideLabels)}</text>

          {/* 3. Solenoid */}
          <rect x="432" y="25" width="190" height="290" rx="14" fill="#13223d" stroke="#34d399" strokeOpacity="0.4" />
          <text x="527" y="54" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('کۆیلی لوولپێچ', hideLabels)}</text>
          {[465, 485, 505, 525, 545, 565, 585].map((cx, idx) => (
            <ellipse key={idx} cx={cx} cy="165" rx="9" ry="34" fill="none" stroke="#fbbf24" strokeWidth="3" />
          ))}
          <line x1="452" y1="165" x2="606" y2="165" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#magArr)" />
          <text x="456" y="122" fill="#fb7185" fontSize="14" fontWeight="800">{L('S', hideLabels)}</text>
          <text x="595" y="122" fill="#34d399" fontSize="14" fontWeight="800">{L('N', hideLabels)}</text>
          <text x="527" y="282" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700">{L('B = μ₀NI / ℓ = μ₀nI', hideLabels)}</text>
        </svg>
      );

    case 'fig5-forces':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="fGrn" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#34d399" />
            </marker>
            <marker id="fRose" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
            <marker id="fGold" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Lorentz force on +q in B into page */}
          <rect x="20" y="22" width="290" height="296" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="165" y="50" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('هێز لەسەر بارگەی +q (F = qvB)', hideLabels)}</text>
          {/* Grid of X (B into page) */}
          {[70, 125, 180, 235, 280].map((gx) =>
            [90, 145, 200, 255].map((gy) => (
              <text key={`${gx}-${gy}`} x={gx} y={gy} fill="#475569" fontSize="16" fontWeight="700">×</text>
            ))
          )}
          <circle cx="165" cy="180" r="56" fill="none" stroke="#34d399" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="165" cy="236" r="10" fill="#fb7185" />
          <text x="165" y="241" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">+</text>
          {/* v right */}
          <line x1="175" y1="236" x2="232" y2="236" stroke="#fbbf24" strokeWidth="3.5" markerEnd="url(#fGold)" />
          <text x="238" y="241" fill="#fbbf24" fontSize="14" fontWeight="700">{L('v', hideLabels)}</text>
          {/* F up to center */}
          <line x1="165" y1="226" x2="165" y2="178" stroke="#34d399" strokeWidth="3.5" markerEnd="url(#fGrn)" />
          <text x="175" y="195" fill="#34d399" fontSize="14" fontWeight="700">{L('F_m', hideLabels)}</text>
          <text x="165" y="302" textAnchor="middle" fill="#cbd5e1" fontSize="12.5">{L('r = mv / qB   |   B (× بۆ ناوەوە)', hideLabels)}</text>

          {/* Right: Two parallel wires */}
          <rect x="330" y="22" width="290" height="296" rx="14" fill="#13223d" stroke="#f472b6" strokeOpacity="0.4" />
          <text x="475" y="50" textAnchor="middle" fill="#f472b6" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('دوو تەلی هاوتەریب', hideLabels)}</text>
          {/* Same direction = attract */}
          <line x1="380" y1="235" x2="380" y2="95" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#fGold)" />
          <line x1="445" y1="235" x2="445" y2="95" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#fGold)" />
          <line x1="382" y1="165" x2="408" y2="165" stroke="#34d399" strokeWidth="3" markerEnd="url(#fGrn)" />
          <line x1="443" y1="165" x2="417" y2="165" stroke="#34d399" strokeWidth="3" markerEnd="url(#fGrn)" />
          <text x="412" y="268" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="700" fontFamily="TajawalLocal">{L('هەمان ئاراستە', hideLabels)}</text>
          <text x="412" y="288" textAnchor="middle" fill="#6ee7b7" fontSize="12.5" fontFamily="TajawalLocal">{L('کێشکردن ←→', hideLabels)}</text>
          {/* Opposite direction = repel */}
          <line x1="518" y1="235" x2="518" y2="95" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#fGold)" />
          <line x1="582" y1="95" x2="582" y2="235" stroke="#fbbf24" strokeWidth="4" markerEnd="url(#fGold)" />
          <line x1="515" y1="165" x2="490" y2="165" stroke="#fb7185" strokeWidth="3" markerEnd="url(#fRose)" />
          <line x1="585" y1="165" x2="610" y2="165" stroke="#fb7185" strokeWidth="3" markerEnd="url(#fRose)" />
          <text x="550" y="268" textAnchor="middle" fill="#fb7185" fontSize="13" fontWeight="700" fontFamily="TajawalLocal">{L('پێچەوانە', hideLabels)}</text>
          <text x="550" y="288" textAnchor="middle" fill="#fca5a5" fontSize="12.5" fontFamily="TajawalLocal">{L('دوورخستنەوە', hideLabels)}</text>
        </svg>
      );

    case 'fig5-galv':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: Ammeter */}
          <rect x="24" y="28" width="285" height="284" rx="14" fill="#13223d" stroke="#34d399" strokeOpacity="0.45" />
          <text x="166" y="60" textAnchor="middle" fill="#34d399" fontSize="15" fontWeight="700" fontFamily="TajawalLocal">{L('ئەمیتەر (پێوانی تەزوو)', hideLabels)}</text>
          <line x1="55" y1="145" x2="278" y2="145" stroke="#cbd5e1" strokeWidth="2.5" />
          <circle cx="166" cy="145" r="24" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
          <text x="166" y="151" textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="800">G</text>
          {/* Parallel shunt */}
          <path d="M 92 145 L 92 215 L 130 215 L 138 203 L 150 227 L 162 203 L 174 227 L 186 203 L 198 215 L 240 215 L 240 145" fill="none" stroke="#34d399" strokeWidth="3" />
          <text x="166" y="250" textAnchor="middle" fill="#34d399" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('بەرگری زۆر بچووک بە هاوڕێک', hideLabels)}</text>
          <text x="166" y="278" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('لە سوڕدا ئەمیتەر بە دواییەک دەبەسترێت', hideLabels)}</text>

          {/* Right: Voltmeter */}
          <rect x="331" y="28" width="285" height="284" rx="14" fill="#13223d" stroke="#fbbf24" strokeOpacity="0.45" />
          <text x="473" y="60" textAnchor="middle" fill="#fbbf24" fontSize="15" fontWeight="700" fontFamily="TajawalLocal">{L('ڤۆڵتمیتەر (پێوانی ڤۆڵتیە)', hideLabels)}</text>
          <line x1="355" y1="165" x2="415" y2="165" stroke="#cbd5e1" strokeWidth="2.5" />
          <circle cx="439" cy="165" r="24" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
          <text x="439" y="171" textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="800">G</text>
          {/* Series large resistor */}
          <path d="M 463 165 L 490 165 L 498 151 L 510 179 L 522 151 L 534 179 L 546 151 L 558 179 L 568 165 L 595 165" fill="none" stroke="#fbbf24" strokeWidth="3" />
          <text x="473" y="245" textAnchor="middle" fill="#fbbf24" fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L('بەرگری زۆر گەورە بە دواییەک', hideLabels)}</text>
          <text x="473" y="278" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('لە سوڕدا ڤۆڵتمیتەر بە هاوڕێک دەبەسترێت', hideLabels)}</text>
        </svg>
      );

    case 'fig5-speaker':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Permanent magnet */}
          <rect x="85" y="70" width="110" height="50" rx="6" fill="#fb7185" fillOpacity="0.35" stroke="#fb7185" strokeWidth="2.5" />
          <text x="140" y="102" textAnchor="middle" fill="#fca5a5" fontSize="18" fontWeight="800">N</text>
          <rect x="85" y="145" width="110" height="50" rx="6" fill="#38bdf8" fillOpacity="0.35" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="140" y="177" textAnchor="middle" fill="#93c5fd" fontSize="18" fontWeight="800">S</text>
          <rect x="85" y="220" width="110" height="50" rx="6" fill="#fb7185" fillOpacity="0.35" stroke="#fb7185" strokeWidth="2.5" />
          <text x="140" y="252" textAnchor="middle" fill="#fca5a5" fontSize="18" fontWeight="800">N</text>
          {/* Voice coil */}
          <rect x="200" y="125" width="58" height="90" rx="6" fill="#fbbf24" fillOpacity="0.22" stroke="#fbbf24" strokeWidth="3" />
          {[136, 150, 164, 178, 192, 206].map((y) => (
            <line key={y} x1="200" y1={y} x2="258" y2={y} stroke="#fbbf24" strokeWidth="2.5" />
          ))}
          <text x="229" y="246" textAnchor="middle" fill="#fbbf24" fontSize="13" fontFamily="TajawalLocal">{L('کۆیلی جووڵاو', hideLabels)}</text>
          {/* Cone */}
          <polygon points="258,125 415,45 415,295 258,215" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
          <text x="348" y="176" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('قووچەکی دەنگ', hideLabels)}</text>
          {/* Sound waves */}
          {[455, 490, 525, 560].map((x, idx) => (
            <path key={idx} d={`M ${x} ${125 - idx * 14} Q ${x + 22} 170 ${x} ${215 + idx * 14}`} fill="none" stroke="#34d399" strokeWidth="3" strokeOpacity={1 - idx * 0.18} />
          ))}
          <text x="515" y="295" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('شەپۆلی دەنگ', hideLabels)}</text>
        </svg>
      );

    case 'fig6-2':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="emfV" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#34d399" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Magnetic field grid (X into page) */}
          {[80, 145, 210, 275, 340, 405, 470, 535].map((gx) =>
            [60, 120, 180, 240, 295].map((gy) => (
              <text key={`${gx}-${gy}`} x={gx} y={gy} fill="#334155" fontSize="18" fontWeight="700">×</text>
            ))
          )}
          <text x="560" y="55" fill="#38bdf8" fontSize="15" fontWeight="700">{L('B (× ناوەوە)', hideLabels)}</text>
          {/* Conducting rod */}
          <rect x="260" y="65" width="38" height="210" rx="10" fill="#1e3a5f" stroke="#fbbf24" strokeWidth="3" />
          {/* Plus charges at top */}
          <text x="279" y="96" textAnchor="middle" fill="#fb7185" fontSize="22" fontWeight="800">{L('+', hideLabels)}</text>
          <text x="279" y="122" textAnchor="middle" fill="#fb7185" fontSize="22" fontWeight="800">{L('+', hideLabels)}</text>
          {/* Minus charges at bottom */}
          <text x="279" y="236" textAnchor="middle" fill="#38bdf8" fontSize="24" fontWeight="800">{L('−', hideLabels)}</text>
          <text x="279" y="262" textAnchor="middle" fill="#38bdf8" fontSize="24" fontWeight="800">{L('−', hideLabels)}</text>
          {/* Velocity vector right */}
          <line x1="305" y1="170" x2="410" y2="170" stroke="#34d399" strokeWidth="4.5" markerEnd="url(#emfV)" />
          <text x="355" y="155" fill="#34d399" fontSize="16" fontWeight="800">{L('v', hideLabels)}</text>
          {/* Length bracket */}
          <line x1="230" y1="65" x2="230" y2="275" stroke="#94a3b8" strokeWidth="2" />
          <text x="212" y="176" fill="#e2e8f0" fontSize="16" fontWeight="700">ℓ</text>
          {/* Formula box */}
          <rect x="445" y="125" width="165" height="90" rx="12" fill="#13223d" stroke="#fbbf24" strokeOpacity="0.5" />
          <text x="527" y="162" textAnchor="middle" fill="#fbbf24" fontSize="18" fontWeight="800">{L('ε = Bℓv', hideLabels)}</text>
          <text x="527" y="192" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily="TajawalLocal">{L('دەستی ڕاست: ناولەپ = (+)', hideLabels)}</text>
        </svg>
      );

    case 'fig6-lenz':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="lzArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Panel 1: Approaching */}
          <rect x="20" y="25" width="290" height="290" rx="14" fill="#13223d" stroke="#34d399" strokeOpacity="0.45" />
          <text x="165" y="55" textAnchor="middle" fill="#34d399" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('نزیکبوونەوەی N ← پاڵنان (N)', hideLabels)}</text>
          {/* Coil */}
          {[55, 72, 89, 106, 123].map((x) => (
            <ellipse key={x} cx={x} cy="155" rx="7" ry="30" fill="none" stroke="#38bdf8" strokeWidth="3" />
          ))}
          <text x="135" y="116" fill="#fb7185" fontSize="16" fontWeight="800">{L('N', hideLabels)}</text>
          <text x="44" y="116" fill="#38bdf8" fontSize="16" fontWeight="800">{L('S', hideLabels)}</text>
          {/* Resistor below */}
          <path d="M 55 185 L 55 245 L 75 245 L 82 234 L 92 256 L 102 234 L 112 256 L 123 245 L 123 185" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
          <text x="89" y="274" textAnchor="middle" fill="#fbbf24" fontSize="13">R</text>
          {/* Magnet moving left */}
          <rect x="195" y="135" width="46" height="40" fill="#fb7185" />
          <rect x="241" y="135" width="46" height="40" fill="#38bdf8" />
          <text x="218" y="161" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">N</text>
          <text x="264" y="161" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">S</text>
          <line x1="255" y1="115" x2="195" y2="115" stroke="#fbbf24" strokeWidth="3.5" markerEnd="url(#lzArr)" />
          <text x="225" y="106" textAnchor="middle" fill="#fbbf24" fontSize="13">v</text>

          {/* Panel 2: Receding */}
          <rect x="330" y="25" width="290" height="290" rx="14" fill="#13223d" stroke="#fb7185" strokeOpacity="0.45" />
          <text x="475" y="55" textAnchor="middle" fill="#fb7185" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('دوورکەوتنەوەی N ← ڕاکێشان (S)', hideLabels)}</text>
          {[365, 382, 399, 416, 433].map((x) => (
            <ellipse key={x} cx={x} cy="155" rx="7" ry="30" fill="none" stroke="#38bdf8" strokeWidth="3" />
          ))}
          <text x="445" y="116" fill="#38bdf8" fontSize="16" fontWeight="800">{L('S', hideLabels)}</text>
          <text x="354" y="116" fill="#fb7185" fontSize="16" fontWeight="800">{L('N', hideLabels)}</text>
          <path d="M 365 185 L 365 245 L 385 245 L 392 234 L 402 256 L 412 234 L 422 256 L 433 245 L 433 185" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
          <text x="399" y="274" textAnchor="middle" fill="#fbbf24" fontSize="13">R</text>
          {/* Magnet moving right */}
          <rect x="505" y="135" width="46" height="40" fill="#fb7185" />
          <rect x="551" y="135" width="46" height="40" fill="#38bdf8" />
          <text x="528" y="161" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">N</text>
          <text x="574" y="161" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">S</text>
          <line x1="510" y1="115" x2="575" y2="115" stroke="#fbbf24" strokeWidth="3.5" markerEnd="url(#lzArr)" />
          <text x="545" y="106" textAnchor="middle" fill="#fbbf24" fontSize="13">v</text>
        </svg>
      );

    case 'fig6-gen':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Left: AC Wave + I_e vs I_m */}
          <rect x="20" y="25" width="300" height="290" rx="14" fill="#13223d" stroke="#38bdf8" strokeOpacity="0.45" />
          <text x="170" y="54" textAnchor="middle" fill="#38bdf8" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('دینەمۆی AC (دوو ئەڵقەی خلیسکاو)', hideLabels)}</text>
          <line x1="45" y1="175" x2="295" y2="175" stroke="#64748b" strokeWidth="1.8" />
          <path d="M 45 175 Q 105 60 165 175 T 285 175" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
          {/* I_max dashed */}
          <line x1="45" y1="118" x2="290" y2="118" stroke="#fb7185" strokeWidth="1.8" strokeDasharray="5 4" />
          <text x="245" y="110" fill="#fb7185" fontSize="13" fontWeight="700">{L('I_m', hideLabels)}</text>
          {/* I_e dashed (0.707) */}
          <line x1="45" y1="135" x2="290" y2="135" stroke="#34d399" strokeWidth="2.2" strokeDasharray="4 3" />
          <text x="235" y="152" fill="#34d399" fontSize="13" fontWeight="700">{L('I_e = 0.707 I_m', hideLabels)}</text>
          <text x="170" y="288" textAnchor="middle" fill="#fbbf24" fontSize="13">{L('ε = NABω·sin(ωt)', hideLabels)}</text>

          {/* Right: DC Wave (Commutator) */}
          <rect x="338" y="25" width="282" height="290" rx="14" fill="#13223d" stroke="#fbbf24" strokeOpacity="0.45" />
          <text x="479" y="54" textAnchor="middle" fill="#fbbf24" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('دینەمۆی DC (تەزووگۆڕ)', hideLabels)}</text>
          <line x1="365" y1="225" x2="595" y2="225" stroke="#64748b" strokeWidth="1.8" />
          <path d="M 365 225 Q 403 105 441 225 Q 479 105 517 225 Q 555 105 593 225" fill="none" stroke="#fbbf24" strokeWidth="3.5" />
          <text x="479" y="264" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontFamily="TajawalLocal">{L('یەک ئاراستە (بەڵام بڕگۆڕاو)', hideLabels)}</text>
          <text x="479" y="288" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="TajawalLocal">{L('دوو ئەڵقەی خلیسکاوی تێدا نییە!', hideLabels)}</text>
        </svg>
      );

    case 'fig6-phasors':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="pV" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
            <marker id="pI" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {[
            { x: 16, title: 'بەرگری پوخت (R)', sub: 'φ = 0° (هاوڕەوگە)', mode: 'R', col: '#34d399' },
            { x: 224, title: 'موگنەبارگی پوخت (L)', sub: 'V پێش I (+π/2)', mode: 'L', col: '#fbbf24' },
            { x: 432, title: 'بارگەگری پوخت (C)', sub: 'V پاش I (-π/2)', mode: 'C', col: '#a78bfa' },
          ].map((item, i) => (
            <g key={i}>
              <rect x={item.x} y="24" width="192" height="292" rx="14" fill="#13223d" stroke={item.col} strokeOpacity="0.45" />
              <text x={item.x + 96} y="52" textAnchor="middle" fill={item.col} fontSize="13.5" fontWeight="700" fontFamily="TajawalLocal">{L(item.title, hideLabels)}</text>
              {/* Phasor diagram */}
              <line x1={item.x + 42} y1="150" x2={item.x + 150} y2="150" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#pI)" />
              <text x={item.x + 156} y="154" fill="#38bdf8" fontSize="13" fontWeight="700">I</text>
              {item.mode === 'R' && (
                <>
                  <line x1={item.x + 42} y1="142" x2={item.x + 132} y2="142" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#pV)" />
                  <text x={item.x + 132} y="132" fill="#fb7185" fontSize="13" fontWeight="700">V</text>
                  {/* Waves in phase */}
                  <path d={`M ${item.x + 25} 240 Q ${item.x + 60} 190 ${item.x + 95} 240 T ${item.x + 165} 240`} fill="none" stroke="#fb7185" strokeWidth="2.5" />
                  <path d={`M ${item.x + 25} 240 Q ${item.x + 60} 205 ${item.x + 95} 240 T ${item.x + 165} 240`} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="4 2" />
                </>
              )}
              {item.mode === 'L' && (
                <>
                  <line x1={item.x + 42} y1="150" x2={item.x + 42} y2="75" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#pV)" />
                  <text x={item.x + 54} y="88" fill="#fb7185" fontSize="13" fontWeight="700">V (+π/2)</text>
                  <path d={`M ${item.x + 25} 240 Q ${item.x + 60} 200 ${item.x + 95} 240 T ${item.x + 165} 240`} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
                  <path d={`M ${item.x + 25} 205 Q ${item.x + 60} 240 ${item.x + 95} 275 T ${item.x + 165} 205`} fill="none" stroke="#fb7185" strokeWidth="2.5" />
                </>
              )}
              {item.mode === 'C' && (
                <>
                  <line x1={item.x + 42} y1="150" x2={item.x + 42} y2="215" stroke="#fb7185" strokeWidth="3.5" markerEnd="url(#pV)" />
                  <text x={item.x + 54} y="208" fill="#fb7185" fontSize="13" fontWeight="700">V (-π/2)</text>
                  <path d={`M ${item.x + 25} 252 Q ${item.x + 60} 222 ${item.x + 95} 252 T ${item.x + 165} 252`} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
                  <path d={`M ${item.x + 25} 280 Q ${item.x + 60} 252 ${item.x + 95} 222 T ${item.x + 165} 280`} fill="none" stroke="#fb7185" strokeWidth="2.5" />
                </>
              )}
              <text x={item.x + 96} y="302" textAnchor="middle" fill="#e2e8f0" fontSize="12.5" fontWeight="700" fontFamily="TajawalLocal">{L(item.sub, hideLabels)}</text>
            </g>
          ))}
        </svg>
      );

    case 'fig6-trans':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Iron core */}
          <rect x="215" y="65" width="210" height="175" rx="14" fill="none" stroke="#64748b" strokeWidth="24" />
          <text x="320" y="158" textAnchor="middle" fill="#94a3b8" fontSize="13" fontFamily="TajawalLocal">{L('ناوکی ئاسنی نەرم', hideLabels)}</text>
          {/* Primary coil (fewer turns = Step Up) */}
          {[95, 125, 155, 185, 210].map((y) => (
            <path key={y} d={`M 192 ${y} Q 215 ${y - 10} 238 ${y}`} fill="none" stroke="#38bdf8" strokeWidth="4" />
          ))}
          <line x1="192" y1="95" x2="115" y2="95" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="192" y1="210" x2="115" y2="210" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="115" cy="152" r="24" fill="#13223d" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="115" y="158" textAnchor="middle" fill="#38bdf8" fontSize="22">~</text>
          <text x="115" y="255" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="700">{L('V₁, N₁ (سەرەتایی)', hideLabels)}</text>

          {/* Secondary coil (more turns) */}
          {[80, 96, 112, 128, 144, 160, 176, 192, 208, 224].map((y) => (
            <path key={y} d={`M 402 ${y} Q 425 ${y - 8} 448 ${y}`} fill="none" stroke="#fbbf24" strokeWidth="3.5" />
          ))}
          <line x1="448" y1="80" x2="528" y2="80" stroke="#fbbf24" strokeWidth="2.5" />
          <line x1="448" y1="224" x2="528" y2="224" stroke="#fbbf24" strokeWidth="2.5" />
          <path d="M 528 80 L 528 118 L 516 126 L 540 138 L 516 150 L 540 162 L 516 174 L 528 182 L 528 224" fill="none" stroke="#fb7185" strokeWidth="3" />
          <text x="556" y="156" fill="#fb7185" fontSize="15" fontWeight="700">R</text>
          <text x="528" y="255" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="700">{L('V₂, N₂ (ناوەندی)', hideLabels)}</text>

          <rect x="145" y="278" width="350" height="44" rx="10" fill="#13223d" stroke="#34d399" strokeOpacity="0.45" />
          <text x="320" y="306" textAnchor="middle" fill="#34d399" fontSize="15" fontWeight="800">{L('V₂ / V₁ = N₂ / N₁ = I₁ / I₂   (بەرزکەرەوە: N₂ > N₁)', hideLabels)}</text>
        </svg>
      );

    case 'fig7-2':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Double slit barrier */}
          <rect x="140" y="35" width="12" height="90" fill="#64748b" />
          <rect x="140" y="145" width="12" height="50" fill="#64748b" />
          <rect x="140" y="215" width="12" height="90" fill="#64748b" />
          {/* Distance d */}
          <line x1="118" y1="135" x2="118" y2="205" stroke="#fbbf24" strokeWidth="2" />
          <text x="102" y="175" fill="#fbbf24" fontSize="16" fontWeight="800">d</text>
          {/* Incoming plane waves */}
          {[55, 80, 105].map((x) => (
            <line key={x} x1={x} y1="75" x2={x} y2="265" stroke="#38bdf8" strokeWidth="2.5" />
          ))}
          {/* Rays to point P on screen */}
          <line x1="152" y1="135" x2="515" y2="85" stroke="#34d399" strokeWidth="2.5" />
          <line x1="152" y1="205" x2="515" y2="85" stroke="#fb7185" strokeWidth="2.5" />
          <line x1="152" y1="170" x2="515" y2="170" stroke="#475569" strokeDasharray="5 4" />
          <line x1="152" y1="170" x2="515" y2="85" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Path difference triangle */}
          <line x1="152" y1="135" x2="174" y2="198" stroke="#fbbf24" strokeWidth="2.5" />
          <text x="235" y="202" fill="#fbbf24" fontSize="14" fontWeight="700">{L('Δr = d·sinθ', hideLabels)}</text>
          <text x="245" y="162" fill="#fbbf24" fontSize="14">{L('θ', hideLabels)}</text>
          {/* Screen with bright/dark fringes */}
          <rect x="515" y="35" width="16" height="270" fill="#1e293b" stroke="#94a3b8" />
          {[85, 128, 170, 212, 255].map((fy, idx) => (
            <circle key={idx} cx="523" cy={fy} r={idx === 2 ? 10 : 7} fill="#fb7185" fillOpacity={idx === 2 ? 1 : 0.75} />
          ))}
          <text x="546" y="175" fill="#fb7185" fontSize="13" fontWeight="700">{L('m=0 (ناوەند)', hideLabels)}</text>
          <text x="546" y="89" fill="#34d399" fontSize="13">{L('m=2', hideLabels)}</text>
          <text x="546" y="132" fill="#34d399" fontSize="13">{L('m=1', hideLabels)}</text>
          <text x="330" y="318" textAnchor="middle" fill="#e2e8f0" fontSize="13.5" fontWeight="700">{L('ڕووناک: d·sinθ = mλ   |   تاریک: d·sinθ = (m + ½)λ', hideLabels)}</text>
        </svg>
      );

    case 'fig7-13':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Top: Single-slit intensity curve (central max 2x wider) */}
          <rect x="24" y="22" width="592" height="140" rx="12" fill="#13223d" stroke="#fb7185" strokeOpacity="0.4" />
          <text x="320" y="46" textAnchor="middle" fill="#fb7185" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('لادان لە تاکەدرز: پانی برژۆڵەی ناوەند ٢× ئەوانی ترە!', hideLabels)}</text>
          <line x1="60" y1="142" x2="580" y2="142" stroke="#475569" strokeWidth="1.5" />
          <path d="M 80 142 Q 110 126 140 142 Q 175 112 210 142 Q 265 142 320 56 Q 375 142 430 142 Q 465 112 500 142 Q 530 126 560 142" fill="#fb7185" fillOpacity="0.22" stroke="#fb7185" strokeWidth="3" />
          <text x="320" y="132" textAnchor="middle" fill="#fbbf24" fontSize="12.5" fontWeight="700">{L('پانی = 2x', hideLabels)}</text>

          {/* Bottom: Diffraction Grating (sharp bright peaks) */}
          <rect x="24" y="180" width="592" height="140" rx="12" fill="#13223d" stroke="#2dd4bf" strokeOpacity="0.45" />
          <text x="320" y="204" textAnchor="middle" fill="#2dd4bf" fontSize="14" fontWeight="700" fontFamily="TajawalLocal">{L('درزەکی لادان (Diffraction Grating): برژۆڵەی زۆر تیژ و ڕووناک', hideLabels)}</text>
          <line x1="60" y1="296" x2="580" y2="296" stroke="#475569" strokeWidth="1.5" />
          {[110, 215, 320, 425, 530].map((px, idx) => (
            <path key={idx} d={`M ${px - 10} 296 L ${px} ${idx === 2 ? 220 : 232} L ${px + 10} 296`} fill="#2dd4bf" fillOpacity="0.35" stroke="#2dd4bf" strokeWidth="3" />
          ))}
          <text x="320" y="313" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="700">{L('d = 1 / N    |    d·sinθ = ±mλ', hideLabels)}</text>
        </svg>
      );

    case 'fig7-21':
      return (
        <svg viewBox="0 0 640 340" className="w-full h-auto block" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <marker id="lasArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#fb7185" />
            </marker>
          </defs>
          <rect width="640" height="340" fill="#0b1324" />
          {/* Optical cavity */}
          <rect x="95" y="95" width="330" height="130" rx="16" fill="#1e1b4b" stroke="#6366f1" strokeWidth="2.5" />
          <text x="260" y="80" textAnchor="middle" fill="#a78bfa" fontSize="14.5" fontWeight="700" fontFamily="TajawalLocal">{L('ناوەندی چالاک (ڕەنگ و λ دیاری دەکات)', hideLabels)}</text>
          {/* 100% mirror left */}
          <rect x="85" y="90" width="16" height="140" rx="4" fill="#38bdf8" />
          <text x="93" y="255" textAnchor="middle" fill="#38bdf8" fontSize="12.5" fontWeight="700" fontFamily="TajawalLocal">{L('ئاوێنەی تەواو', hideLabels)}</text>
          <text x="93" y="274" textAnchor="middle" fill="#94a3b8" fontSize="11.5">(100%)</text>
          {/* Semi-transparent mirror right */}
          <rect x="415" y="90" width="14" height="140" rx="4" fill="#38bdf8" fillOpacity="0.45" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 3" />
          <text x="422" y="255" textAnchor="middle" fill="#34d399" fontSize="12.5" fontWeight="700" fontFamily="TajawalLocal">{L('ئاوێنەی نیمچە ڕوون', hideLabels)}</text>
          {/* Excited atoms */}
          {[150, 215, 280, 345].map((ax, i) => (
            <g key={i}>
              <circle cx={ax} cy={i % 2 === 0 ? 132 : 184} r="10" fill="#fbbf24" fillOpacity="0.3" stroke="#fbbf24" strokeWidth="2" />
              <circle cx={ax} cy={i % 2 === 0 ? 132 : 184} r="3" fill="#fbbf24" />
            </g>
          ))}
          {/* Coherent waves inside + laser beam exiting */}
          {[138, 160, 182].map((y, idx) => (
            <line key={idx} x1="106" y1={y} x2="610" y2={y} stroke="#fb7185" strokeWidth={idx === 1 ? 4 : 2.2} strokeOpacity="0.9" markerEnd="url(#lasArr)" />
          ))}
          <text x="530" y="122" textAnchor="middle" fill="#fb7185" fontSize="14" fontWeight="800" fontFamily="TajawalLocal">{L('تیشکی لەیزەر', hideLabels)}</text>
          <text x="530" y="214" textAnchor="middle" fill="#fda4af" fontSize="12" fontFamily="TajawalLocal">{L('هاوبار • تاک شەپۆل', hideLabels)}</text>
          <text x="320" y="314" textAnchor="middle" fill="#cbd5e1" fontSize="12.5" fontFamily="TajawalLocal">{L('٣ کردار: هەڵمژین ← دەرچوونی لەخۆوە ← دەرچوونی بزوێنراو', hideLabels)}</text>
        </svg>
      );

    default:
      return null;
  }
};
