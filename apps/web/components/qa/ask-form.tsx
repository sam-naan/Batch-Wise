'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, FormError, Input, Select } from '@/components/ui/field';
import { SEMESTERS } from '@/lib/constants';
import { pluralize } from '@/lib/format';
import { invokeFunction } from '@/lib/functions';
import { createClient } from '@/lib/supabase/client';
import { MarkdownEditor } from './markdown-editor';

type Subject = { id: number; name: string; semester: number | null; kind: string };
type Match = { id: number; title: string; similarity: number; answer_count: number; status: string };

export function AskForm({ collegeId, subjects, canBeAnonymous }: { collegeId: number; subjects: Subject[]; canBeAnonymous: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [semester, setSemester] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // "Already answered?" — debounced semantic search while the title is typed.
  useEffect(() => {
    const text = title.trim();
    if (text.length < 12) {
      setMatches([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await createClient().auth.getSession();
        const result = await invokeFunction<{ matches: Match[] }>('ai', { action: 'similar', text }, data.session?.access_token);
        if (!cancelled) setMatches(result.matches.slice(0, 3));
      } catch {
        if (!cancelled) setMatches([]);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [title]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from('questions')
      .insert({
        college_id: collegeId,
        title: title.trim(),
        body: body.trim() || null,
        subject_id: subjectId ? Number(subjectId) : null,
        semester: semester ? Number(semester) : null,
        is_anonymous: anonymous,
      })
      .select('id')
      .single();
    if (insertError || !data) {
      setPending(false);
      setError(insertError?.message ?? 'Could not post your question. Please try again.');
      return;
    }
    // Store the embedding so the next junior finds this question. Best effort.
    const { data: session } = await supabase.auth.getSession();
    await invokeFunction('ai', { action: 'embed-question', question_id: data.id }, session.session?.access_token).catch(() => {});
    router.push(`/q/${data.id}?asked=1`);
  }

  const subject = subjects.find((s) => String(s.id) === subjectId);
  const courses = subjects.filter((s) => s.kind === 'course');
  const topics = subjects.filter((s) => s.kind === 'topic');

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormError message={error} />
      <Field label="Your question" htmlFor="title" hint="One clear sentence. 10–160 characters.">
        <Input
          id="title"
          required
          minLength={10}
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="How should I prepare for the DBMS lab internal?"
        />
      </Field>

      {matches.length > 0 ? (
        <aside aria-live="polite" className="animate-pop rounded-[var(--radius-card)] border border-accent/40 bg-accent-soft p-4">
          <p className="font-bold">Already answered? Check these first</p>
          <ul className="mt-2 space-y-1.5">
            {matches.map((m) => (
              <li key={m.id}>
                <Link href={`/q/${m.id}`} target="_blank" className="underline underline-offset-2 hover:text-indigo">
                  {m.title}
                </Link>{' '}
                <span className="text-sm text-muted">
                  · {m.status === 'solved' ? 'Solved' : pluralize(m.answer_count, 'answer')}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}

      <MarkdownEditor
        label="Details (optional)"
        value={body}
        onChange={setBody}
        maxLength={5000}
        placeholder="What have you tried? What exactly is confusing? Never share phone numbers or payment IDs."
      />

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Subject or topic" htmlFor="subject" hint="Helps us notify the right seniors.">
          <Select
            id="subject"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              const s = subjects.find((x) => String(x.id) === e.target.value);
              if (s?.semester && !semester) setSemester(String(s.semester));
            }}
          >
            <option value="">Choose a subject</option>
            <optgroup label="Courses">
              {courses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.semester ? ` · Sem ${s.semester}` : ''}
                </option>
              ))}
            </optgroup>
            <optgroup label="Topics">
              {topics.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          </Select>
        </Field>
        <Field label="Semester" htmlFor="semester">
          <Select id="semester" value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">—</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Sem {s}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {canBeAnonymous ? (
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
          <Checkbox
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            label={
              <span className="inline-flex items-center gap-2">
                <EyeOff className="size-4" aria-hidden /> Ask anonymously
              </span>
            }
            hint="Other students won't see your name. Moderators can, only to act on ragging or harassment reports."
          />
        </div>
      ) : null}

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {subject ? `Goes to seniors who know ${subject.name}.` : 'Goes to seniors who are active and helpful.'}
        </p>
        <Button type="submit" loading={pending} disabled={title.trim().length < 10}>
          Post question
        </Button>
      </div>
    </form>
  );
}
