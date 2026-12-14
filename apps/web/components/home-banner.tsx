/** A short welcome strip at the top of the home feed, in the logo's blues. */
export function HomeBanner({ name, branch, semester }: { name: string; branch?: string | null; semester?: number | null }) {
  const details = [branch, semester ? `Semester ${semester}` : null].filter(Boolean).join(' · ');
  return (
    <section aria-label="Welcome" className="brand-cover rounded-[var(--radius-card)] px-4 py-3 sm:px-5">
      <p className="font-display text-lg font-extrabold tracking-[-0.01em] sm:text-xl">Hi, {name.split(' ')[0]}</p>
      {details ? <p className="truncate text-sm text-white/75">{details}</p> : null}
    </section>
  );
}
