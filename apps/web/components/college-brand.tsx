import Image from 'next/image';
import { COLLEGE } from '@/lib/college';

/** College logo + name. `hero` is the large login-page version. */
export function CollegeBrand({ variant = 'compact', tone = 'default' }: { variant?: 'hero' | 'compact'; tone?: 'default' | 'light' }) {
  if (variant === 'hero') {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="rise relative isolate" style={{ '--d': '0s' } as React.CSSProperties}>
          <div aria-hidden className="absolute inset-2 -z-10 rounded-full bg-[var(--glow-a)] blur-2xl" />
          <Image src={COLLEGE.logo} alt={`${COLLEGE.name} logo`} width={132} height={132} priority className="size-28 sm:size-32" />
        </div>
        <h1
          className="rise mt-4 font-display text-[clamp(1.2rem,6.2vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.03em] whitespace-nowrap"
          style={{ '--d': '0.08s' } as React.CSSProperties}
        >
          {COLLEGE.name}
        </h1>
        <p
          className="rise mt-2 text-xs font-bold tracking-[0.14em] text-muted uppercase"
          style={{ '--d': '0.16s' } as React.CSSProperties}
        >
          {COLLEGE.city} · {COLLEGE.university}
        </p>
      </div>
    );
  }
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2.5">
      <Image src={COLLEGE.logo} alt="" width={36} height={36} className="size-9 shrink-0" />
      <span className="min-w-0 leading-tight">
        <span className={`block font-display text-[15px] font-extrabold text-balance ${tone === 'light' ? 'text-white' : ''}`}>{COLLEGE.name}</span>
        <span className={`block truncate text-xs ${tone === 'light' ? 'text-chrome-muted' : 'text-muted'}`}>Batch Wise · {COLLEGE.city}</span>
      </span>
    </span>
  );
}
