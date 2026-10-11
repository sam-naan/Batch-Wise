'use client';

import { useEffect } from 'react';

/**
 * Drives the pointer-reactive surfaces: the spotlight position (--mx/--my) and a slight tilt (--rx/--ry) on
 * .tile-interactive cards. Mouse and trackpad only, never with reduced motion. One listener for the whole app.
 */
export function PointerFx() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let current: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const reset = (el: HTMLElement) => {
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    };

    const apply = () => {
      frame = 0;
      if (!last) return;
      const target = (last.target as Element | null)?.closest<HTMLElement>('.tile-interactive, .spotlight') ?? null;
      if (current && current !== target) reset(current);
      current = target;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const x = last.clientX - rect.left;
      const y = last.clientY - rect.top;
      target.style.setProperty('--mx', `${x}px`);
      target.style.setProperty('--my', `${y}px`);
      if (target.classList.contains('tile-interactive')) {
        const px = x / rect.width - 0.5;
        const py = y / rect.height - 0.5;
        target.style.setProperty('--rx', `${(-py * 3).toFixed(2)}deg`);
        target.style.setProperty('--ry', `${(px * 4).toFixed(2)}deg`);
      }
    };

    const onMove = (event: PointerEvent) => {
      last = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
