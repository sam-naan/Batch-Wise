export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight ${className}`}>
      <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden>
        <rect width="64" height="64" rx="14" fill="var(--indigo)" />
        <rect x="14" y="16" width="36" height="26" rx="3" fill="none" stroke="var(--bg)" strokeWidth="3.5" />
        <path d="M22 42v8M42 42v8" stroke="var(--bg)" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="32" cy="16" r="4.5" fill="var(--accent)" />
        <path d="M22 26h20M22 33h12" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      Batch Wise
    </span>
  );
}
