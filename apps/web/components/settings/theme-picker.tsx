'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/components/ui/cn';

type Theme = 'system' | 'light' | 'dark';

export function ThemePicker() {
  const [theme, setTheme] = useState<Theme>('system');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bw-theme');
      if (saved === 'light' || saved === 'dark') setTheme(saved);
    } catch {
      // storage unavailable: stay on system
    }
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    try {
      if (next === 'system') localStorage.removeItem('bw-theme');
      else localStorage.setItem('bw-theme', next);
    } catch {
      // ignore
    }
    if (next === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
  }

  const options = [
    { value: 'system' as const, label: 'System', icon: Monitor },
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
  ];
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex gap-1 rounded-lg bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={theme === o.value}
          onClick={() => choose(o.value)}
          className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm', theme === o.value ? 'bg-surface font-bold shadow-sm' : 'text-muted')}
        >
          <o.icon className="size-4" aria-hidden /> {o.label}
        </button>
      ))}
    </div>
  );
}
