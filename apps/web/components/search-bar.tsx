'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { Check, LoaderCircle, Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { Sheet } from '@/components/ui/sheet';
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

/**
 * One short search box that searches as you type, with a Filters panel: semester pills and subject chips
 * grouped by semester (your own branch only). Everything applies at once; active filters show as removable chips.
 */
export function SearchBar({
  q,
  subject,
  semester,
  status,
  subjects,
  currentSemester,
}: {
  q: string;
  subject: string;
  semester: string;
  status: string;
  subjects: Option[];
  currentSemester?: number | null;
}) {
  const router = useRouter();
  const [text, setText] = useState(q);
  const [sub, setSub] = useState(subject);
  const [sem, setSem] = useState(semester);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const closeFilters = useCallback(() => setOpen(false), []);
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
    const timer = setTimeout(() => go(text, sub, sem), 280);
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

  const pick = (nextSub: string, nextSem: string) => {
    setSub(nextSub);
    setSem(nextSem);
    go(text, nextSub, nextSem); // filters apply on tap, without waiting for the typing pause
  };

  // Picking a semester narrows the subject list to that semester; a chosen subject from another semester is dropped.
  const chooseSemester = (next: string) => {
    const chosen = subjects.find((subject) => String(subject.id) === sub);
    pick(next && chosen && String(chosen.semester) !== next ? '' : sub, next);
  };

  const active = (sub ? 1 : 0) + (sem ? 1 : 0);
  const subjectName = subjects.find((s) => String(s.id) === sub)?.name;
  const bySemester = new Map<number | null, Option[]>();
  subjects.forEach((s) => bySemester.set(s.semester, [...(bySemester.get(s.semester) ?? []), s]));
  const groups = [...bySemester.entries()]
    .filter(([groupSemester]) => !sem || String(groupSemester) === sem)
    .sort(([a], [b]) => {
      // Your own semester first, then the rest in order.
      if (a === currentSemester) return -1;
      if (b === currentSemester) return 1;
      return (a ?? 99) - (b ?? 99);
    });

  const pill = (on: boolean) =>
    cn(
      'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors active:scale-95',
      on ? 'border-indigo bg-indigo text-bg' : 'border-line bg-surface hover:border-indigo/50 hover:bg-indigo-soft',
    );

  return (
    <form
      action="/"
      role="search"
      className="space-y-2.5"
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
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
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
            className="h-11 w-full rounded-[var(--radius-card)] border border-line bg-surface pr-16 pl-10 text-[15px] shadow-sm placeholder:text-muted focus:border-indigo focus:ring-2 focus:ring-indigo/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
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
                className="inline-flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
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
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-[var(--radius-card)] border px-3.5 text-sm font-bold shadow-sm transition-colors active:scale-95',
            open || active ? 'border-indigo bg-indigo-soft text-indigo' : 'border-line bg-surface hover:bg-surface-2',
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          <span className="hidden sm:inline">Filters</span>
          {active ? (
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-indigo text-xs text-bg">{active}</span>
          ) : null}
        </button>
      </div>

      {active && !open ? (
        <div className="flex flex-wrap items-center gap-2">
          {sem ? (
            <button type="button" onClick={() => pick(sub, '')} className={cn(pill(true), 'py-1 text-xs')}>
              Semester {sem} <X className="size-3.5" aria-hidden />
              <span className="sr-only">remove</span>
            </button>
          ) : null}
          {sub && subjectName ? (
            <button type="button" onClick={() => pick('', sem)} className={cn(pill(true), 'max-w-full py-1 text-xs')}>
              <span className="truncate">{subjectName}</span> <X className="size-3.5 shrink-0" aria-hidden />
              <span className="sr-only">remove</span>
            </button>
          ) : null}
          <button type="button" onClick={() => pick('', '')} className="text-xs font-semibold text-muted hover:text-ink">
            Clear all
          </button>
        </div>
      ) : null}

      <Sheet open={open} onClose={closeFilters} variant="dialog" label="Filter questions">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="font-sans text-lg font-bold">Filter questions</h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={closeFilters}
            className="inline-flex size-9 items-center justify-center rounded-full transition-transform hover:bg-surface-2 active:scale-90"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <fieldset>
            <legend className="mb-2.5 text-xs font-bold tracking-wide text-muted uppercase">Semester</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!sem} onClick={() => chooseSemester('')} className={pill(!sem)}>
                Any
              </button>
              {SEMESTERS.map((n) => (
                <button key={n} type="button" aria-pressed={sem === String(n)} onClick={() => chooseSemester(sem === String(n) ? '' : String(n))} className={pill(sem === String(n))}>
                  {n}
                  {n === currentSemester ? <span aria-label="your semester" className="size-1.5 rounded-full bg-accent" /> : null}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-xs font-bold tracking-wide text-muted uppercase">
              {sem ? `Subjects in semester ${sem}` : 'All subjects'}
            </legend>
            {subjects.length === 0 ? (
              <p className="text-sm text-muted">No subjects for your branch yet.</p>
            ) : groups.length === 0 ? (
              <p className="rounded-[var(--radius-control)] bg-surface-2 px-3 py-3 text-sm text-muted">
                No subjects for semester {sem} in your branch yet. Pick another semester, or Any.
              </p>
            ) : (
              <div key={sem || 'all'} className="animate-pop space-y-5">
                {groups.map(([groupSemester, list]) => (
                  <div key={groupSemester ?? 'general'}>
                    {sem ? null : (
                      <p className="mb-2 text-xs font-semibold text-muted">
                        {groupSemester ? `Semester ${groupSemester}` : 'General'}
                        {groupSemester === currentSemester ? <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] text-ink uppercase">Yours</span> : null}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {list.map((s) => {
                        const on = sub === String(s.id);
                        return (
                          <button key={s.id} type="button" aria-pressed={on} onClick={() => pick(on ? '' : String(s.id), sem)} className={cn(pill(on), 'max-w-full text-left')}>
                            {on ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                            <span className="truncate">{s.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </fieldset>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 py-3.5">
          <button
            type="button"
            onClick={() => pick('', '')}
            disabled={!active}
            className="text-sm font-semibold text-indigo hover:underline disabled:text-muted disabled:no-underline"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={closeFilters}
            className="btn-key inline-flex h-10 items-center rounded-[var(--radius-control)] bg-accent px-6 font-bold text-accent-ink transition-[transform,box-shadow] duration-200"
          >
            Show results
          </button>
        </div>
      </Sheet>
    </form>
  );
}
