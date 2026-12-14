'use client';

import { BrandLockup } from '@/components/brand-lockup';

/**
 * The logo animation that opens the app: the mark builds big, shrinks as the name unfolds beside it, then the whole
 * screen fades away. It plays every time the app is opened (the inline script in app/layout.tsx sets <html data-intro>);
 * a tap skips it.
 */
export function AppIntro() {
  return (
    <div
      aria-hidden
      className="app-intro on-chrome"
      onClick={() => document.documentElement.removeAttribute('data-intro')}
    >
      <div className="intro-lockup">
        <BrandLockup size={40} className="text-white" />
      </div>
    </div>
  );
}
