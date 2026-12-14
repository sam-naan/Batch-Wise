import type { ReactNode } from 'react';

/** Single-colour line drawing of a notice board, per the design system. */
function NoticeBoard() {
  return (
    <svg width="96" height="72" viewBox="0 0 96 72" fill="none" aria-hidden className="float-block text-indigo">
      <rect x="6" y="6" width="84" height="54" rx="6" stroke="currentColor" strokeWidth="2" />
      <rect x="16" y="16" width="26" height="18" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <rect x="50" y="14" width="30" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <rect x="50" y="34" width="22" height="16" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="29" cy="16" r="2.5" fill="var(--accent)" />
      <circle cx="65" cy="14" r="2.5" fill="var(--accent)" />
      <path d="M22 60v8M74 60v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line bg-surface/70 px-6 py-12 text-center">
      <NoticeBoard />
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      {children ? <p className="mt-1 max-w-md text-muted">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
