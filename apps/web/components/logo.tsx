import { cn } from '@/components/ui/cn';
import { MARK_COLUMNS } from './brand-paths';

/**
 * Batch Wise mark: three isometric columns rising like batches, the senior-most capped in marigold.
 * `animated` plays the build-up (columns rise, then the cap lands) used by the intro splash.
 */
export function BrandMark({ size = 28, animated = false, className }: { size?: number; animated?: boolean; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      className={cn('shrink-0 overflow-visible', animated && 'mark-animate', className)}
    >
      {MARK_COLUMNS.map((col, i) => (
        <g key={i} className="mark-col" style={{ '--d': `${0.08 + i * 0.14}s` } as React.CSSProperties}>
          <path d={col.left} fill="var(--mark-left)" />
          <path d={col.right} fill="var(--mark-right)" />
          {i < MARK_COLUMNS.length - 1 ? <path d={col.top} fill="var(--mark-top)" /> : null}
        </g>
      ))}
      <path className="mark-cap" d={MARK_COLUMNS[2].top} fill="var(--mark-cap)" />
    </svg>
  );
}

export function Logo({ className = '', size = 28 }: { className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-[-0.02em]', className)}>
      <BrandMark size={size} />
      <span>
        Batch<span className="text-accent">Wise</span>
      </span>
    </span>
  );
}
