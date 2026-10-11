'use client';

import { useId, useState } from 'react';
import { Markdown } from '@/components/ui/markdown';
import { cn } from '@/components/ui/cn';
import { Textarea } from '@/components/ui/field';

export function MarkdownEditor({
  value,
  onChange,
  maxLength,
  placeholder,
  label,
  rows = 6,
  required,
}: {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
  label: string;
  rows?: number;
  required?: boolean;
}) {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const id = useId();
  const tabClass = (active: boolean) =>
    cn('rounded-md px-3 py-1 text-sm', active ? 'bg-surface font-bold text-ink shadow-sm' : 'text-muted hover:text-ink');

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-bold">
          {label}
        </label>
        <div role="tablist" aria-label="Editor mode" className="flex gap-1 rounded-lg bg-surface-2 p-1">
          <button type="button" role="tab" aria-selected={tab === 'write'} className={tabClass(tab === 'write')} onClick={() => setTab('write')}>
            Write
          </button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tabClass(tab === 'preview')} onClick={() => setTab('preview')}>
            Preview
          </button>
        </div>
      </div>
      {tab === 'write' ? (
        <Textarea
          id={id}
          value={value}
          rows={rows}
          maxLength={maxLength}
          required={required}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div className="min-h-28 rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2.5">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-muted">Nothing to preview yet.</p>}
        </div>
      )}
      <div className="flex justify-between text-xs text-muted">
        <span>Markdown works: **bold**, - lists, `code`, [links](https://…)</span>
        <span className={cn('font-mono', value.length > maxLength * 0.9 && 'text-warn')}>
          {value.length}/{maxLength}
        </span>
      </div>
    </div>
  );
}
