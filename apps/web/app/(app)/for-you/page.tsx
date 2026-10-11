import type { Metadata } from 'next';
import { QuestionCard } from '@/components/qa/question-card';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { getSubjects } from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'For you' };

export default async function ForYouPage() {
  const supabase = await createClient();
  const [subjects, { data: questions }, { count: helpCount }] = await Promise.all([
    getSubjects(),
    supabase.rpc('get_for_you', { p_limit: 30 }),
    supabase.from('profile_subjects').select('subject_id', { count: 'exact', head: true }).eq('can_help', true),
  ]);
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const rows = questions ?? [];

  return (
    <>
      <PageHeader title="For you" description="Questions from juniors that you are well placed to answer." />
      {!helpCount ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-accent/40 bg-accent-soft p-4">
          <p>List the subjects you can help with and juniors&apos; questions will find you.</p>
          <ButtonLink href="/settings#subjects" size="sm">
            Choose subjects
          </ButtonLink>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="Nothing waiting for you" action={<ButtonLink variant="ghost" href="/?status=unanswered">See unanswered questions</ButtonLink>}>
          When a junior asks about a subject you know, it shows up here.
        </EmptyState>
      ) : (
        <div className="stagger space-y-3">
          {rows.map((q) => (
            <QuestionCard key={q.id} question={q} subjectName={q.subject_id ? names.get(q.subject_id) : undefined} />
          ))}
        </div>
      )}
    </>
  );
}
