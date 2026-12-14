// Three small cartoon scenes for the landing page. Pure SVG: every movement is a CSS animation (see .toon-* in globals.css).

const SKIN = '#f4c7a1';
const INK = '#2a2140';

function Face({ x, y, glasses }: { x: number; y: number; glasses?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r="26" fill={SKIN} />
      <circle cx={x - 15} cy={y + 8} r="4.5" fill="#f19a8a" opacity="0.5" />
      <circle cx={x + 15} cy={y + 8} r="4.5" fill="#f19a8a" opacity="0.5" />
      <g className="toon-blink" style={{ ['--t' as string]: '4.2s' }}>
        <circle cx={x - 9} cy={y + 2} r="3.2" fill={INK} />
        <circle cx={x + 9} cy={y + 2} r="3.2" fill={INK} />
      </g>
      {glasses ? (
        <g fill="none" stroke={INK} strokeWidth="2">
          <circle cx={x - 9} cy={y + 2} r="8" />
          <circle cx={x + 9} cy={y + 2} r="8" />
          <path d={`M${x - 1} ${y + 2} h2`} />
        </g>
      ) : null}
      <path d={`M${x - 8} ${y + 12} Q${x} ${y + 19} ${x + 8} ${y + 12}`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

/** A junior raises a hand and a question mark pops up. */
export function AskScene() {
  return (
    <svg viewBox="0 0 320 190" className="toon h-full w-full" role="img" aria-label="A student asks a question">
      <ellipse cx="160" cy="178" rx="112" ry="8" fill="#000" opacity="0.18" />
      <g className="toon-bob" style={{ ['--t' as string]: '3.2s' }}>
        <rect x="92" y="108" width="56" height="62" rx="22" fill="#7b8ce8" />
        <g className="toon-wave" style={{ ['--t' as string]: '1.6s' }}>
          <rect x="144" y="76" width="13" height="44" rx="6.5" fill="#7b8ce8" />
          <circle cx="150.5" cy="75" r="8" fill={SKIN} />
        </g>
        <Face x={120} y={88} />
        <path d="M93 84 C93 56 147 56 147 84 C138 70 102 70 93 84Z" fill={INK} />
      </g>
      <rect x="62" y="150" width="130" height="26" rx="8" fill="#2b3a8c" />
      <rect x="62" y="150" width="130" height="6" rx="3" fill="#5468d4" />
      <rect x="150" y="140" width="30" height="12" rx="3" fill="#f0b13e" />
      <g className="toon-pop" style={{ ['--t' as string]: '3.6s' }}>
        <rect x="186" y="14" width="96" height="64" rx="22" fill="#fff" />
        <path d="M198 74 L184 94 L214 76Z" fill="#fff" />
        <text x="234" y="62" textAnchor="middle" fontSize="44" fontWeight="800" fill="#f0b13e" fontFamily="system-ui, sans-serif">
          ?
        </text>
      </g>
      <text className="toon-floatup" style={{ ['--t' as string]: '3.2s', ['--d' as string]: '0.4s' }} x="288" y="62" fontSize="20" fontWeight="800" fill="#7b8ce8" fontFamily="system-ui, sans-serif">
        ?
      </text>
      <text className="toon-floatup" style={{ ['--t' as string]: '3.2s', ['--d' as string]: '1.4s' }} x="40" y="70" fontSize="16" fontWeight="800" fill="#f0b13e" fontFamily="system-ui, sans-serif">
        ?
      </text>
    </svg>
  );
}

/** A senior is pinged, and answers slide in one after another. */
export function AnswerScene() {
  return (
    <svg viewBox="0 0 320 190" className="toon h-full w-full" role="img" aria-label="A senior answers">
      <ellipse cx="160" cy="178" rx="112" ry="8" fill="#000" opacity="0.18" />
      <g>
        <circle className="toon-ping" style={{ ['--t' as string]: '2s' }} cx="50" cy="44" r="16" fill="none" stroke="#f0b13e" strokeWidth="3" />
        <circle className="toon-ping" style={{ ['--t' as string]: '2s', ['--d' as string]: '0.7s' }} cx="50" cy="44" r="16" fill="none" stroke="#f0b13e" strokeWidth="3" />
        <g className="toon-bob" style={{ ['--t' as string]: '1.4s' }}>
          <path d="M34 54 Q34 30 50 30 Q66 30 66 54 L72 62 H28Z" fill="#f0b13e" />
          <circle cx="50" cy="68" r="5" fill="#f0b13e" />
        </g>
      </g>
      <g className="toon-bob" style={{ ['--t' as string]: '3.6s' }}>
        <rect x="64" y="110" width="58" height="62" rx="22" fill="#f0b13e" />
        <rect x="58" y="128" width="12" height="34" rx="6" fill="#f0b13e" />
        <rect x="116" y="128" width="12" height="34" rx="6" fill="#f0b13e" />
        <Face x={93} y={90} glasses />
        <path d="M66 84 C66 58 120 58 120 84 C112 72 74 72 66 84Z" fill="#5a3825" />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} className="toon-answer" style={{ ['--d' as string]: `${i * 0.55}s`, ['--t' as string]: '4.4s' }}>
          <rect x="148" y={22 + i * 50} width="158" height="40" rx="14" fill="#fff" />
          <circle cx="170" cy={42 + i * 50} r="10" fill="#1d7a4f" />
          <path d={`M165 ${42 + i * 50} l4 4 l7 -8`} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="188" y={34 + i * 50} width={96 - i * 12} height="6" rx="3" fill="#c9d0ee" />
          <rect x="188" y={46 + i * 50} width={68 - i * 8} height="6" rx="3" fill="#dde1f3" />
        </g>
      ))}
    </svg>
  );
}

/** A trophy mascot cheers on a podium shaped like the logo, with stars and confetti. */
export function GrowScene() {
  const star = 'M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6Z';
  return (
    <svg viewBox="0 0 320 190" className="toon h-full w-full" role="img" aria-label="A trophy on a podium">
      <ellipse cx="160" cy="178" rx="112" ry="8" fill="#000" opacity="0.18" />
      <rect className="toon-rise" style={{ ['--d' as string]: '0s' }} x="86" y="126" width="46" height="46" rx="6" fill="#7b8ce8" />
      <rect className="toon-rise" style={{ ['--d' as string]: '0.15s' }} x="137" y="96" width="46" height="76" rx="6" fill="#2b3a8c" />
      <rect className="toon-rise" style={{ ['--d' as string]: '0.3s' }} x="188" y="140" width="46" height="32" rx="6" fill="#1c2560" />
      <g className="toon-bob" style={{ ['--t' as string]: '2.4s' }}>
        <g className="toon-wave" style={{ ['--t' as string]: '1.2s' }}>
          <rect x="116" y="52" width="9" height="26" rx="4.5" fill="#f0b13e" />
        </g>
        <g className="toon-wave" style={{ ['--t' as string]: '1.2s', ['--d' as string]: '0.3s' }}>
          <rect x="195" y="52" width="9" height="26" rx="4.5" fill="#f0b13e" />
        </g>
        <path d="M130 46 h60 v22 a30 30 0 0 1 -60 0z" fill="#f0b13e" />
        <rect x="153" y="94" width="14" height="10" fill="#e09a23" />
        <rect x="142" y="102" width="36" height="8" rx="3" fill="#f0b13e" />
        <circle cx="150" cy="66" r="3.2" fill={INK} />
        <circle cx="170" cy="66" r="3.2" fill={INK} />
        <path d="M151 74 Q160 83 169 74" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="143" cy="74" r="4" fill="#f19a8a" opacity="0.55" />
        <circle cx="177" cy="74" r="4" fill="#f19a8a" opacity="0.55" />
        <path d="M138 54 q0 -4 6 -4" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      </g>
      <text className="toon-floatup" style={{ ['--t' as string]: '2.6s' }} x="226" y="92" fontSize="22" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">
        +10
      </text>
      {[
        [58, 52, '0s', '#f0b13e'],
        [268, 44, '0.6s', '#fff'],
        [40, 120, '1.1s', '#7b8ce8'],
        [286, 112, '1.6s', '#f0b13e'],
      ].map(([x, y, d, c]) => (
        <g key={String(x)} transform={`translate(${x} ${y})`}>
          <path className="toon-twinkle" style={{ ['--d' as string]: String(d) }} d={star} fill={String(c)} />
        </g>
      ))}
      {[
        [100, '#f0b13e', '0s'],
        [140, '#7b8ce8', '0.5s'],
        [200, '#fff', '1s'],
        [240, '#f0b13e', '1.5s'],
      ].map(([x, c, d]) => (
        <rect key={String(x)} className="toon-fall" style={{ ['--d' as string]: String(d) }} x={Number(x)} y="10" width="7" height="11" rx="2" fill={String(c)} />
      ))}
    </svg>
  );
}
