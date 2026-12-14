import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { BrandLockup } from '@/components/brand-lockup';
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

const TRUST = [
  { icon: ShieldCheck, text: 'Verified students' },
  { icon: Lock, text: 'No portal password' },
  { icon: Sparkles, text: 'Free' },
];

/**
 * What signed-out visitors see at "/". One screen, no scrolling. The logo builds itself in the middle of the screen,
 * the name unfolds beside it, and the pair glides up into the header; then a card plays three cartoon scenes in turn
 * with the sign-in button underneath. All motion is CSS, so nothing waits on a script.
 */
export default function Welcome() {
  return (
    <div className="landing fixed inset-0 flex flex-col overflow-hidden text-white">
      <div aria-hidden className="landing-dots pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="land-orb absolute -top-24 -left-16 size-72 rounded-full bg-[#5468d4]/45 blur-3xl" style={{ '--t': '16s' } as React.CSSProperties} />
        <span className="land-orb absolute top-1/3 -right-24 size-80 rounded-full bg-[#f0b13e]/20 blur-3xl" style={{ '--t': '19s' } as React.CSSProperties} />
        <span className="land-orb absolute -bottom-24 left-1/4 size-72 rounded-full bg-[#7b8ce8]/30 blur-3xl" style={{ '--t': '22s' } as React.CSSProperties} />
      </div>

      {/* The logo lockup starts in the middle of the screen, then glides up into the header (see .land-title). */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-center">
        <div className="land-title">
          <BrandLockup size={28} />
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col items-center px-5 pb-4 text-center">
        <div className="shrink-0">
          <p className="land-in inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-white/75 uppercase" style={{ '--i': 0 } as React.CSSProperties}>
            <span className="size-1.5 rounded-full bg-[#f0b13e]" /> Question board · {COLLEGE.city}
          </p>
          <h1 className="land-in mt-3 font-display text-[clamp(1.9rem,8.4vw,2.9rem)] leading-[1.04] font-extrabold tracking-[-0.03em]" style={{ '--i': 1 } as React.CSSProperties}>
            Ask the batches above{' '}
            <span className="land-underline relative inline-block text-[#f0b13e]">
              you.
            </span>
          </h1>
          <p className="land-in mt-2.5 text-sm text-white/70 [@media(max-height:680px)]:hidden" style={{ '--i': 2 } as React.CSSProperties}>
            Juniors ask, seniors answer, and every answer stays for the next batch.
          </p>
        </div>

        <div className="land-in my-3.5 flex min-h-0 w-full flex-1 flex-col items-center justify-center" style={{ '--i': 4 } as React.CSSProperties}>
          <div className="land-card relative min-h-[14rem] w-full flex-1 overflow-hidden rounded-[1.75rem] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.7)] sm:max-h-[22rem]" aria-live="off">
            <div aria-hidden className="scene-glow pointer-events-none absolute inset-0" />
            {SLIDES.map(({ Scene, title, text }, i) => (
              <figure key={title} className="land-slide absolute inset-0 flex flex-col px-4 pt-3 pb-4" style={{ '--s': i } as React.CSSProperties}>
                <span className="absolute top-3.5 left-4 rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white/80">
                  Step {i + 1} of {SLIDES.length}
                </span>
                <div className="min-h-0 flex-1 pt-3">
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

        <div className="land-in w-full shrink-0" style={{ '--i': 6 } as React.CSSProperties}>
          <Link
            href="/login"
            className="student-cta group relative flex items-center gap-3 overflow-hidden rounded-[1.75rem] bg-white p-2.5 pr-3.5 text-left text-[#1c2346] shadow-[0_22px_55px_-14px_rgba(240,177,62,0.55),0_18px_40px_-12px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-1 active:scale-[0.98] sm:gap-4 sm:p-3 sm:pr-4"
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
          <ul className="mt-3 flex items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/60">
            {TRUST.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-1">
                <Icon className="size-3.5 text-[#f0b13e]" aria-hidden /> {text}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
