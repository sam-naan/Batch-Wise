import { Check } from 'lucide-react';
import { cn } from '@/components/ui/cn';

/** "Step 2 of 4" indicator for multi-step auth forms. */
export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="mb-5 flex items-center gap-2" aria-label={`Step ${current + 1} of ${labels.length}: ${labels[current]}`}>
      {labels.map((label, i) => (
        <li key={label} className="flex flex-1 flex-col items-center gap-1 text-center">
          <span
            aria-hidden
            className={cn(
              'flex size-7 items-center justify-center rounded-full font-mono text-xs font-medium',
              i < current && 'bg-good text-white dark:text-bg',
              i === current && 'bg-indigo text-bg',
              i > current && 'bg-surface-2 text-muted',
            )}
          >
            {i < current ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={cn('text-[11px] leading-tight', i === current ? 'font-bold text-ink' : 'text-muted')}>{label}</span>
        </li>
      ))}
    </ol>
  );
}
