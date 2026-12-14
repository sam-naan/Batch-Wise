'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';

type Subject = { id: number; name: string; semester: number | null; kind: string };
type Choice = 'none' | 'took' | 'help';

export function SubjectsForm({ profileId, subjects, initial }: { profileId: string; subjects: Subject[]; initial: Record<number, Choice> }) {
  const router = useRouter();
  const toast = useToast();
  const [choices, setChoices] = useState<Record<number, Choice>>(initial);
  const [pending, setPending] = useState(false);
  const [filter, setFilter] = useState('');

  const visible = useMemo(
    () => subjects.filter((s) => s.name.toLowerCase().includes(filter.trim().toLowerCase())),
    [subjects, filter],
  );
  const groups = useMemo(() => {
    const bySemester = new Map<number | null, Subject[]>();
    visible.forEach((subject) => bySemester.set(subject.semester, [...(bySemester.get(subject.semester) ?? []), subject]));
    return [...bySemester.entries()].sort(([a], [b]) => (a ?? 99) - (b ?? 99));
  }, [visible]);
  const helpCount = Object.values(choices).filter((c) => c === 'help').length;

  async function save() {
    setPending(true);
    const supabase = createClient();
    const keep = Object.entries(choices).filter(([, c]) => c !== 'none');
    const removed = Object.entries(choices).filter(([id, c]) => c === 'none' && initial[Number(id)] && initial[Number(id)] !== 'none');
    const upsert = keep.length
      ? await supabase
          .from('profile_subjects')
          .upsert(keep.map(([id, c]) => ({ profile_id: profileId, subject_id: Number(id), can_help: c === 'help' })))
      : { error: null };
    const del = removed.length
      ? await supabase.from('profile_subjects').delete().eq('profile_id', profileId).in('subject_id', removed.map(([id]) => Number(id)))
      : { error: null };
    setPending(false);
    const err = upsert.error ?? del.error;
    if (err) return toast(err.message, 'error');
    toast(helpCount ? `Saved. Questions about ${helpCount} subject${helpCount === 1 ? '' : 's'} will find you.` : 'Saved.');
    router.refresh();
  }

  const option = (subjectId: number, value: Choice, label: string) => {
    const active = (choices[subjectId] ?? 'none') === value;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => setChoices((c) => ({ ...c, [subjectId]: value }))}
        className={cn(
          'rounded-md px-2.5 py-1 text-xs whitespace-nowrap',
          active ? (value === 'help' ? 'bg-good-soft font-bold text-good' : value === 'took' ? 'bg-indigo-soft font-bold text-indigo' : 'bg-surface font-bold shadow-sm') : 'text-muted hover:text-ink',
        )}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <input
        type="search"
        aria-label="Filter subjects"
        placeholder="Filter subjects…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="h-10 w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 focus:border-indigo focus:outline-none"
      />
      <ul className="max-h-[420px] overflow-y-auto rounded-[var(--radius-control)] border border-line">
        {groups.length === 0 ? <li className="px-3 py-4 text-sm text-muted">No subjects match.</li> : null}
        {groups.map(([semester, list]) => (
          <li key={semester ?? 'general'}>
            <p className="sticky top-0 z-10 border-b border-line bg-surface-2 px-3 py-1.5 text-xs font-bold tracking-wide text-muted uppercase">
              {semester ? `Semester ${semester}` : 'General'}
            </p>
            <ul className="divide-y divide-line">
              {list.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span className="text-[15px]">{s.name}</span>
                  <span className="flex gap-1 rounded-lg bg-surface-2 p-0.5" role="group" aria-label={s.name}>
                    {option(s.id, 'none', '—')}
                    {option(s.id, 'took', 'I took it')}
                    {option(s.id, 'help', 'I can help')}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">“I can help” sends you questions from juniors on that subject.</p>
        <Button onClick={save} loading={pending}>
          Save subjects
        </Button>
      </div>
    </div>
  );
}
