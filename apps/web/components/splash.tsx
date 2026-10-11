'use client';

import { useEffect } from 'react';
import { BrandMark } from './logo';

const WORD = [
  ['B', 'a', 't', 'c', 'h'],
  ['W', 'i', 's', 'e'],
] as const;

declare global {
  interface Window {
    __bwIntro?: 'wait' | 'play' | 'out' | 'done';
    __bwPlayIntro?: () => void;
  }
}

/**
 * Intro shown each time the app is opened or refreshed (see the inline script in app/layout.tsx). The animation
 * is pure CSS and hidden unless <html data-splash> is set. It is held at its first frame until this component
 * has hydrated, then started on the next painted frame, so it always plays from the start.
 */
export function Splash() {
  useEffect(() => {
    const root = document.documentElement;
    // If React re-rendered the document it removed the attributes the head scripts set: put them back.
    if (window.__bwIntro && window.__bwIntro !== 'done' && !root.dataset.splash) root.dataset.splash = window.__bwIntro;
    try {
      const theme = localStorage.getItem('bw-theme');
      if ((theme === 'light' || theme === 'dark') && root.dataset.theme !== theme) root.dataset.theme = theme;
    } catch {
      // storage unavailable: system theme
    }
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => window.__bwPlayIntro?.());
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  let i = 0;
  return (
    <div className="splash" aria-hidden>
      <div className="splash-inner flex flex-col items-center">
        <div className="relative">
          <BrandMark size={128} animated />
          <div className="splash-ground absolute -bottom-3 left-1/2 h-3 w-28 -translate-x-1/2 rounded-[50%] bg-[var(--tile-shadow)] opacity-60 blur-md" />
        </div>
        <p className="mt-7 overflow-hidden px-1 pb-1 font-display text-[2.75rem] leading-none font-extrabold tracking-[-0.035em]">
          {WORD.map((part, p) => (
            <span key={p} className={p === 1 ? 'text-accent' : undefined}>
              {part.map((ch) => (
                <span key={i} className="splash-letter" style={{ '--i': i++ } as React.CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </p>
        <p className="splash-tag mt-3 text-sm tracking-[0.02em] text-muted">Ask the batches above you</p>
      </div>
    </div>
  );
}
