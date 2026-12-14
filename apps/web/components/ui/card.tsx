import type { ComponentProps } from 'react';
import { cn } from './cn';

export function Card({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cn('tile rounded-[var(--radius-card)]', className)} {...rest} />;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[1.75rem] font-extrabold tracking-[-0.025em] sm:text-4xl">{title}</h1>
        <span aria-hidden className="mt-2 block h-1 w-10 rounded-full bg-accent" />
        {description ? <p className="mt-1.5 max-w-[60ch] text-pretty text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
