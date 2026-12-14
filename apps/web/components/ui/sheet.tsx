'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn';

/**
 * A pop-up layer that eases in and out: a drawer from the right, or a dialog that is a bottom sheet on phones and a
 * centred card from `sm` up. Rendered at the page root, so a blurred or transformed parent cannot clip it.
 */
export function Sheet({
  open,
  onClose,
  variant,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  variant: 'drawer' | 'dialog';
  label: string;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false); // in the page
  const [shown, setShown] = useState(false); // eased in
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Two frames: the closed state must paint first, or there is nothing to animate from.
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    setShown(false);
    const timer = setTimeout(() => setMounted(false), 300);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [mounted, onClose]);

  useEffect(() => {
    if (shown) panel.current?.focus();
  }, [shown]);

  if (!mounted) return null;
  const ease = 'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close"
        onClick={onClose}
        className={cn('absolute inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300', shown ? 'opacity-100' : 'opacity-0')}
      />
      {variant === 'drawer' ? (
        <div
          ref={panel}
          tabIndex={-1}
          className={cn(
            'on-chrome absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto border-l border-white/10 bg-chrome pb-[env(safe-area-inset-bottom)] text-white shadow-[var(--shadow)] outline-none will-change-transform',
            ease,
            shown ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          {children}
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center sm:items-center sm:p-6">
          <div
            ref={panel}
            tabIndex={-1}
            className={cn(
              'pointer-events-auto flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-[var(--shadow)] outline-none will-change-transform sm:max-h-[80dvh] sm:max-w-xl sm:rounded-2xl',
              ease,
              shown ? 'translate-y-0 opacity-100 sm:scale-100' : 'translate-y-full opacity-0 sm:translate-y-3 sm:scale-95',
            )}
          >
            {children}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
