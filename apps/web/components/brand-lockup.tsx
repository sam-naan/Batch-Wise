import { cn } from '@/components/ui/cn';
import { MARK_COLUMNS } from './brand-paths';

/**
 * The Batch Wise logo as a lockup that builds itself: the three columns rise one after another, the marigold cap
 * lands on the tallest, then the name unfolds beside the mark. Pure SVG and CSS (see .land-col, .land-cap and
 * .land-word in globals.css), used by the landing page and the start-of-app intro.
 */
export function BrandLockup({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center font-display font-extrabold tracking-[-0.02em]', className)} style={{ fontSize: Math.round(size * 0.72) }}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 overflow-visible">
        {MARK_COLUMNS.map((col, i) => (
          <g key={i} className="land-col" style={{ '--d': `${0.1 + i * 0.15}s` } as React.CSSProperties}>
            <path d={col.left} fill="var(--mark-left)" />
            <path d={col.right} fill="var(--mark-right)" />
            {i < MARK_COLUMNS.length - 1 ? <path d={col.top} fill="var(--mark-top)" /> : null}
          </g>
        ))}
        <path className="land-cap" d={MARK_COLUMNS[2].top} fill="var(--mark-cap, #f0b13e)" />
      </svg>
      <span className="land-word overflow-hidden whitespace-nowrap">
        <span className="block pl-2">
          Batch<span className="text-accent">Wise</span>
        </span>
      </span>
    </span>
  );
}
