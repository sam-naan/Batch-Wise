import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MessageCircleQuestion, Trophy, UsersRound } from 'lucide-react';
import { MARK_COLUMNS } from '@/components/brand-paths';
import { COLLEGE } from '@/lib/college';

export const metadata: Metadata = {
  title: 'Welcome',
  description: 'Ask the batches above you. Seniors answer, helpful answers earn points, and every answer stays for the next batch.',
};

const HEADLINE = ['Ask', 'the', 'batches', 'above', 'you.'];

const STEPS = [
  { icon: MessageCircleQuestion, title: 'Ask', text: 'Post a question for your subject, even anonymously.' },
  { icon: UsersRound, title: 'Get answers', text: 'Seniors in your branch are notified and reply fast.' },
  { icon: Trophy, title: 'Grow', text: 'Earn points, connect with people and climb the board.' },
];

const TAGS = ['DBMS', 'Operating Systems', 'Placements', 'Lab internals', 'VTU notes', 'Projects'];

/** The page signed-out visitors see at "/". Everything animates in with CSS only; nothing waits on a script. */
export default function Welcome() {
  return (
    <div className="landing relative isolate min-h-dvh overflow-hidden text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="land-orb absolute -top-24 -left-16 size-72 rounded-full bg-[#5468d4]/45 blur-3xl" style={{ '--t': '16s' } as React.CSSProperties} />
        <span className="land-orb absolute top-1/3 -right-24 size-80 rounded-full bg-[#f0b13e]/20 blur-3xl" style={{ '--t': '19s' } as React.CSSProperties} />
        <span className="land-orb absolute -bottom-24 left-1/4 size-72 rounded-full bg-[#7b8ce8]/30 blur-3xl" style={{ '--t': '22s' } as React.CSSProperties} />
      </div>

      <header className="land-in mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5" style={{ '--i': 0 } as React.CSSProperties}>
        <span className="inline-flex min-w-0 items-center gap-2.5">
          <Image src={COLLEGE.logo} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full bg-white p-0.5" />
          <span className="truncate font-display text-[15px] font-bold">{COLLEGE.name}</span>
        </span>
        <Link href="/login" className="shrink-0 rounded-full border border-white/25 px-4 py-1.5 text-sm font-bold transition hover:bg-white/10">
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col items-center px-5 pt-6 pb-14 text-center sm:pt-12">
        <svg width="104" height="104" viewBox="0 0 64 64" aria-hidden className="overflow-visible drop-shadow-[0_12px_30px_rgba(84,104,212,0.55)]">
          {MARK_COLUMNS.map((col, i) => (
            <g key={i} className="land-col" style={{ '--d': `${0.15 + i * 0.16}s` } as React.CSSProperties}>
              <path d={col.left} fill="#2b3a8c" />
              <path d={col.right} fill="#1c2560" />
              {i < MARK_COLUMNS.length - 1 ? <path d={col.top} fill="#7b8ce8" /> : null}
            </g>
          ))}
          <path className="land-cap" d={MARK_COLUMNS[2].top} fill="#f0b13e" />
        </svg>

        <p className="land-in mt-6 text-xs font-bold tracking-[0.2em] text-white/60 uppercase" style={{ '--i': 5 } as React.CSSProperties}>
          Batch Wise · {COLLEGE.city}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-[2.6rem] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-6xl">
          {HEADLINE.map((word, i) => (
            <span key={word} className="land-in mr-[0.28em] inline-block last:mr-0" style={{ '--i': 6 + i } as React.CSSProperties}>
              {i === HEADLINE.length - 1 ? <span className="text-[#f0b13e]">{word}</span> : word}
            </span>
          ))}
        </h1>
        <p className="land-in mt-5 max-w-xl text-base text-white/75 sm:text-lg" style={{ '--i': 12 } as React.CSSProperties}>
          Juniors ask, seniors answer, and every answer stays for the next batch. Your college&apos;s own question board.
        </p>

        <ul aria-hidden className="mt-7 flex max-w-2xl flex-wrap justify-center gap-2">
          {TAGS.map((tag, i) => (
            <li
              key={tag}
              className="land-in land-float rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm backdrop-blur"
              style={{ '--i': 13 + i, '--f': `${5 + (i % 3)}s`, '--fd': `${i * 0.4}s` } as React.CSSProperties}
            >
              {tag}
            </li>
          ))}
        </ul>

        <ul className="mt-12 grid w-full gap-3 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="land-in rounded-2xl border border-white/15 bg-white/[0.07] p-5 text-left backdrop-blur transition-colors hover:bg-white/[0.12]"
              style={{ '--i': 19 + i } as React.CSSProperties}
            >
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[#f0b13e] text-[#3d2700]">
                <Icon className="size-5" strokeWidth={2} aria-hidden />
              </span>
              <h2 className="mt-3 font-display text-lg font-bold">{title}</h2>
              <p className="mt-1 text-sm text-white/70">{text}</p>
            </li>
          ))}
        </ul>

        <div className="land-in mt-14 w-full max-w-md" style={{ '--i': 23 } as React.CSSProperties}>
          <Link href="/login" className="student-cta group relative flex items-center gap-3 overflow-hidden rounded-[1.75rem] bg-white p-2.5 pr-3.5 text-left sm:gap-4 sm:p-3 sm:pr-4 text-[#1c2346] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:-translate-y-1 active:scale-[0.98]">
            <span className="relative inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-[#e7eaf8] sm:size-14">
              <Image src={COLLEGE.logo} alt="" width={48} height={48} className="size-10 sm:size-12" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold tracking-wide text-[#5d6488] uppercase">I am a</span>
              <span className="block whitespace-nowrap font-display text-base font-extrabold tracking-[-0.01em] sm:text-2xl">Student at Jain College</span>
            </span>
            <span className="cta-arrow inline-flex size-10 shrink-0 sm:size-11 items-center justify-center rounded-full bg-[#2b3a8c] text-white transition-colors group-hover:bg-[#1c2560]">
              <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
          <p className="mt-3 text-xs text-white/55">Verified students only. We never ask for your college portal password.</p>
        </div>
      </main>
    </div>
  );
}
