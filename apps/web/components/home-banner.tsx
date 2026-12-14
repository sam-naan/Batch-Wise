import Link from 'next/link';
import { Plus, Sparkles } from 'lucide-react';

/** The welcome strip at the top of the home feed, in the logo's blues with the marigold action. */
export function HomeBanner({ name, branch, semester }: { name: string; branch?: string | null; semester?: number | null }) {
  const details = [branch, semester ? `Semester ${semester}` : null].filter(Boolean).join(' · ');
  return (
    <section aria-label="Welcome" className="brand-cover rounded-[var(--radius-card)] p-5 sm:p-6">
      <p className="text-sm text-white/70">Welcome back</p>
      <p className="mt-0.5 font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Hi, {name.split(' ')[0]}</p>
      {details ? <p className="mt-1 text-sm text-white/75">{details}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/ask"
          className="btn-key inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] bg-accent px-4 font-bold text-accent-ink transition-[transform,box-shadow] duration-200"
        >
          <Plus className="size-4" aria-hidden /> Ask a question
        </Link>
        <Link
          href="/for-you"
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-white/30 bg-white/10 px-4 font-bold text-white transition hover:bg-white/20"
        >
          <Sparkles className="size-4" aria-hidden /> For you
        </Link>
      </div>
    </section>
  );
}
