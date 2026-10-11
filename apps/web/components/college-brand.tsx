import Image from 'next/image';
import { COLLEGE } from '@/lib/college';

/** College logo + name. `hero` is the large login-page version. */
export function CollegeBrand({ variant = 'compact' }: { variant?: 'hero' | 'compact' }) {
  if (variant === 'hero') {
    return (
      <div className="flex flex-col items-center text-center">
        <Image src={COLLEGE.logo} alt={`${COLLEGE.name} logo`} width={132} height={132} priority className="size-28 sm:size-32" />
        <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold text-balance sm:text-4xl">{COLLEGE.name}</h1>
        <p className="mt-1 text-sm font-bold tracking-wide text-muted uppercase">
          {COLLEGE.city} · {COLLEGE.university}
        </p>
      </div>
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <Image src={COLLEGE.logo} alt="" width={36} height={36} className="size-9 shrink-0" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-[15px] font-extrabold">{COLLEGE.name}</span>
        <span className="block truncate text-xs text-muted">Batch Wise · {COLLEGE.city}</span>
      </span>
    </span>
  );
}
