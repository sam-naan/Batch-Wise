import { BrandMark } from './logo';

/**
 * Short intro shown once per browser session (see the inline script in app/layout.tsx).
 * Pure CSS: it is hidden unless <html data-splash> is set, then plays and fades itself out.
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden>
      <div className="flex flex-col items-center">
        <BrandMark size={112} animated />
        <p className="splash-word mt-5 font-display text-4xl font-extrabold tracking-[-0.03em]">
          Batch<span className="text-accent">Wise</span>
        </p>
        <p className="splash-tag mt-2 text-sm text-muted">Ask the batches above you</p>
      </div>
    </div>
  );
}
