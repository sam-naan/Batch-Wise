'use client';

import { BrandLockup } from '@/components/brand-lockup';

/**
 * The logo animation that opens the app. It is shown once per browser session (the inline script in app/layout.tsx
 * sets <html data-intro> when it should play) and fades away by itself; a tap skips it.
 */
export function AppIntro() {
  return (
    <div
      aria-hidden
      className="app-intro on-chrome"
      onClick={() => document.documentElement.removeAttribute('data-intro')}
    >
      <BrandLockup size={44} className="text-white" />
    </div>
  );
}
