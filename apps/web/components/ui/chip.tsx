import Link from 'next/link';
import type { ReactNode } from 'react';
import { batchLabel } from '@/lib/format';
import { cn } from './cn';

export function BatchChip({ joinYear, alumni, className }: { joinYear: number; alumni?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-indigo-soft px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-indigo',
        className,
      )}
    >
      {batchLabel(joinYear, { alumni })}
    </span>
  );
}

// Subject chips take a colour from the logo's palette, stable per subject.
const SUBJECT_TONES = ['bg-accent-soft text-ink', 'bg-indigo-soft text-indigo', 'bg-sky-soft text-deep', 'bg-good-soft text-good'];

export function SubjectChip({ name, href, id }: { name: string; href?: string; id?: number }) {
  const classes = cn(
    'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap',
    SUBJECT_TONES[(id ?? name.length) % SUBJECT_TONES.length],
  );
  return href ? (
    <Link href={href} className={cn(classes, 'hover:underline')}>
      {name}
    </Link>
  ) : (
    <span className={classes}>{name}</span>
  );
}

export function StatusPill({ status, answerCount }: { status: 'open' | 'solved' | 'closed'; answerCount: number }) {
  if (status === 'solved') return <Pill tone="good">Solved</Pill>;
  if (status === 'closed') return <Pill tone="muted">Closed</Pill>;
  if (answerCount === 0) return <Pill tone="warn">Unanswered</Pill>;
  return <Pill tone="muted">Answered ({answerCount})</Pill>;
}

const tones = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  muted: 'bg-surface-2 text-muted',
  indigo: 'bg-indigo-soft text-indigo',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-ink',
};

export function Pill({ tone = 'muted', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  );
}
