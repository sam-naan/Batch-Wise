'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

type Toast = { id: number; message: string; tone: 'default' | 'error' };
const ToastContext = createContext<(message: string, tone?: Toast['tone']) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, tone: Toast['tone'] = 'default') => {
    setToasts((current) => [...current.slice(-2), { id: Date.now() + Math.random(), message, tone }]);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDone={() => setToasts((c) => c.filter((x) => x.id !== t.id))} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, toast.tone === 'error' ? 5000 : 3000);
    return () => clearTimeout(timer);
  }, [onDone, toast.tone]);
  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className={`animate-pop pointer-events-auto max-w-md rounded-[var(--radius-control)] px-4 py-2.5 text-sm font-bold shadow-[var(--shadow)] ${
        toast.tone === 'error' ? 'bg-danger text-white dark:text-bg' : 'bg-ink text-bg'
      }`}
    >
      {toast.message}
    </div>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
