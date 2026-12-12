'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { LoaderCircle, Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { SEMESTERS } from '@/lib/constants';

type Option = { id: number; name: string; semester: number | null };

function buildHref(q: string, subject: string, semester: string, status: string) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (subject) params.set('subject', subject);
  if (semester) params.set('semester', semester);
  if (status) params.set('status', status);
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

const selectClass =
  'h-9 w-full rounded-[var(--radius-control)] border border-line bg-surface px-2.5 text-sm focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/25';

/**
 * One short search box. Results update as you type; Enter searches at once, "/" jumps to the box, and the
 * subject and semester filters sit behind a single Filters button.
 */
export function SearchBar({
  q,
  subject,
  semester,
  status,
  subjects,
}: {
  q: string;
  subject: string;
  semester: string;
  status: string;
  subjects: Option[];
}) {
  const router = useRouter();
  const [text, setText] = useState(q);
  const [sub, setSub] = useState(subject);
  const [sem, setSem] = useState(semester);
  const [open, setOpen] = useState(Boolean(subject || semester));
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const current = useRef(buildHref(q, subject, semester, status));

  const go = useCallback(
    (nextQ: string, nextSub: string, nextSem: string) => {
      const href = buildHref(nextQ, nextSub, nextSem, status);
      if (href === current.current) return;
      current.current = href;
      startTransition(() => router.replace(href, { scroll: false }));
    },
    [router, status],
  );

  // Search as you type, after a short pause.
  useEffect(() => {
    const timer = setTimeout(() => go(text, sub, sem), 300);
    return () => clearTimeout(timer);
  }, [text, sub, sem, go]);

  // Follow the URL when something else changes it (a status chip, a subject link).
  useEffect(() => {
    setSub(subject);
    setSem(semester);
    current.current = buildHref(q, subject, semester, status);
  }, [q, subject, semester, status]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const active = (sub ? 1 : 0) + (sem ? 1 : 0);
  const bySemester = new Map<number | null, Option[]>();
  subjects.forEach((s) => bySemester.set(s.semester, [...(bySemester.get(s.semester) ?? []), s]));
  const groups = [...bySemester.entries()].sort(([a], [b]) => (a ?? 99) - (b ?? 99));

  return (
    <form
      action="/"
      role="search"
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        go(text, sub, sem);
      }}
    >
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Search questions
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            ref={input}
            id="q"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search questions"
            className="h-10 w-full rounded-[var(--radius-control)] border border-line bg-surface pr-16 pl-9 text-[15px] placeholder:text-muted focus:border-indigo focus:ring-2 focus:ring-indigo/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
            {pending ? <LoaderCircle className="size-4 animate-spin text-muted" aria-hidden /> : null}
            {text ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setText('');
                  input.current?.focus();
                }}
                className="inline-flex size-6 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : (
              <kbd className="hidden rounded border border-line px-1.5 text-xs text-muted sm:inline">/</kbd>
            )}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="search-filters"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-sm font-semibold',
            open || active ? 'border-indigo bg-indigo-soft text-indigo' : 'border-line bg-surface hover:bg-surface-2',
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          <span className="hidden sm:inline">Filters</span>
          {active ? <span className="rounded-full bg-primary px-1.5 text-xs text-primary-ink">{active}</span> : null}
        </button>
      </div>
      {open ? (
        <div id="search-filters" className="animate-pop grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
          <select name="subject" value={sub} onChange={(e) => setSub(e.target.value)} aria-label="Subject" className={selectClass}>
            <option value="">All subjects in my branch</option>
            {groups.map(([sem, list]) => (
              <optgroup key={sem ?? 'other'} label={sem ? `Semester ${sem}` : 'General'}>
                {list.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select name="semester" value={sem} onChange={(e) => setSem(e.target.value)} aria-label="Semester" className={selectClass}>
            <option value="">Any semester</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
          {active ? (
            <button
              type="button"
              onClick={() => {
                setSub('');
                setSem('');
              }}
              className="h-9 rounded-[var(--radius-control)] px-3 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-ink"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
