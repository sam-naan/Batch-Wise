/** Isometric blocks drifting behind the sign-in screens, echoing the Batch Wise mark. Decorative only. */
const BLOCKS = [
  { x: '6%', y: '12%', s: 54, o: 0.55, t: '11s', d: '0s', r: '-4deg' },
  { x: '84%', y: '8%', s: 38, o: 0.45, t: '9s', d: '-3s', r: '5deg' },
  { x: '90%', y: '46%', s: 64, o: 0.35, t: '13s', d: '-6s', r: '-3deg' },
  { x: '2%', y: '58%', s: 30, o: 0.4, t: '8s', d: '-2s', r: '6deg' },
  { x: '12%', y: '86%', s: 46, o: 0.3, t: '12s', d: '-8s', r: '-5deg' },
  { x: '78%', y: '82%', s: 26, o: 0.5, t: '10s', d: '-4s', r: '4deg' },
];

function Block({ size }: { size: number }) {
  return (
    <svg width={size} height={size * (28 / 24)} viewBox="0 0 24 28" aria-hidden>
      <path d="M0 7 L12 14 L12 28 L0 21Z" fill="var(--mark-left)" />
      <path d="M24 7 L12 14 L12 28 L24 21Z" fill="var(--mark-right)" />
      <path d="M12 0 L24 7 L12 14 L0 7Z" fill="var(--mark-top)" />
    </svg>
  );
}

export function BlockField() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {BLOCKS.map((b, i) => (
        <div
          key={i}
          className="float-block absolute"
          style={
            { left: b.x, top: b.y, opacity: b.o * 0.5, '--t': b.t, '--d': b.d, '--r': b.r } as React.CSSProperties
          }
        >
          <Block size={b.s} />
        </div>
      ))}
    </div>
  );
}
