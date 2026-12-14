import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AnswerScene, AskScene, GrowScene } from '@/components/landing/scenes';
import { COLLEGE } from '@/lib/college';

export const metadata: Metadata = {
  title: 'Welcome',
  description: 'Ask the batches above you. Seniors answer, helpful answers earn points, and every answer stays for the next batch.',
};

const SLIDES = [
  { Scene: AskScene, title: 'Ask', text: 'Post a question for your subject, even anonymously.' },
  { Scene: AnswerScene, title: 'Get answers', text: 'Seniors in your branch are notified and reply fast.' },
  { Scene: GrowScene, title: 'Grow', text: 'Earn points, connect with people and climb the board.' },
];

/**
 * What signed-out visitors see at "/". One screen, no scrolling: a card that plays three cartoon scenes in turn,
 * with the sign-in button underneath. All motion is CSS, so nothing waits on a script.
 */
export default function Welcome() {
  return (
    <div className="landing fixed inset-0 flex flex-col overflow-hidden text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="land-orb absolute -top-24 -left-16 size-72 rounded-full bg-[#5468d4]/45 blur-3xl" style={{ '--t': '16s' } as React.CSSProperties} />
        <span className="land-orb absolute top-1/3 -right-24 size-80 rounded-full bg-[#f0b13e]/20 blur-3xl" style={{ '--t': '19s' } as React.CSSProperties} />
        <span className="land-orb absolute -bottom-24 left-1/4 size-72 rounded-full bg-[#7b8ce8]/30 blur-3xl" style={{ '--t': '22s' } as React.CSSProperties} />
      </div>

      <header className="land-in mx-auto flex h-14 w-full max-w-lg shrink-0 items-center justify-between gap-3 px-5" style={{ '--i': 0 } as React.CSSProperties}>
        <span className="inline-flex min-w-0 items-center gap-2.5">
          <Image src={COLLEGE.logo} alt="" width={32} height={32} className="size-8 shrink-0 rounded-full bg-white p-0.5" />
          <span className="truncate font-display text-[13px] font-bold sm:text-[15px]">{COLLEGE.name}</span>
        </span>
        <Link href="/login" className="shrink-0 rounded-full border border-white/25 px-4 py-1.5 text-sm font-bold transition hover:bg-white/10 active:scale-95">
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col items-center px-5 pb-5 text-center">
        <div className="shrink-0">
          <p className="land-in text-[11px] font-bold tracking-[0.2em] text-white/60 uppercase" style={{ '--i': 2 } as React.CSSProperties}>
            Batch Wise · {COLLEGE.city}
          </p>
          <h1 className="land-in mt-1.5 font-display text-[clamp(1.85rem,8vw,2.75rem)] leading-[1.05] font-extrabold tracking-[-0.03em]" style={{ '--i': 3 } as React.CSSProperties}>
            Ask the batches above <span className="text-[#f0b13e]">you.</span>
          </h1>
          <p className="land-in mt-2 text-sm text-white/70 [@media(max-height:680px)]:hidden" style={{ '--i': 4 } as React.CSSProperties}>
            Juniors ask, seniors answer, and every answer stays for the next batch.
          </p>
        </div>

        <div className="land-in my-3 flex min-h-0 w-full flex-1 flex-col items-center justify-center" style={{ '--i': 6 } as React.CSSProperties}>
          <div className="relative min-h-[14rem] w-full flex-1 overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/[0.08] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] backdrop-blur sm:max-h-[22rem]" aria-live="off">
            {SLIDES.map(({ Scene, title, text }, i) => (
              <figure key={title} className="land-slide absolute inset-0 flex flex-col px-4 pt-3 pb-4" style={{ '--s': i } as React.CSSProperties}>
                <div className="min-h-0 flex-1">
                  <Scene />
                </div>
                <figcaption className="shrink-0">
                  <span className="block font-display text-xl font-extrabold">{title}</span>
                  <span className="mt-0.5 block text-sm text-white/70">{text}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div aria-hidden className="mt-3 flex gap-1.5">
            {SLIDES.map(({ title }, i) => (
              <span key={title} className="land-dot h-1.5 rounded-full bg-white" style={{ '--s': i } as React.CSSProperties} />
            ))}
          </div>
        </div>

        <div className="land-in w-full shrink-0" style={{ '--i': 8 } as React.CSSProperties}>
          <Link
            href="/login"
            className="student-cta group relative flex items-center gap-3 overflow-hidden rounded-[1.75rem] bg-white p-2.5 pr-3.5 text-left text-[#1c2346] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:-translate-y-1 active:scale-[0.98] sm:gap-4 sm:p-3 sm:pr-4"
          >
            <span className="relative inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-[#e7eaf8] sm:size-14">
              <Image src={COLLEGE.logo} alt="" width={48} height={48} className="size-10 sm:size-12" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold tracking-wide text-[#5d6488] uppercase">I am a</span>
              <span className="block font-display text-base font-extrabold tracking-[-0.01em] whitespace-nowrap sm:text-2xl">Student at Jain College</span>
            </span>
            <span className="cta-arrow inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#2b3a8c] text-white transition-colors group-hover:bg-[#1c2560] sm:size-11">
              <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
          <p className="mt-2.5 text-xs text-white/55">Verified students only. We never ask for your college portal password.</p>
        </div>
      </main>
    </div>
  );
}
