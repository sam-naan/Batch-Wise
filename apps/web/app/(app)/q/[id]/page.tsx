import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, CircleCheck, EyeOff, History, WandSparkles } from 'lucide-react';
import { AnswerActions } from '@/components/qa/answer-actions';
import { AnswerComposer } from '@/components/qa/answer-composer';
import { AuthorLine } from '@/components/qa/author-line';
import { QuestionActions } from '@/components/qa/question-actions';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { Pill, StatusPill, SubjectChip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Markdown } from '@/components/ui/markdown';
import { isMod } from '@/lib/constants';
import { monthYear, pluralize, timeAgo } from '@/lib/format';
import { getAuthors, getSubjects } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ asked?: string }> };

const QUESTION_COLUMNS =
  'id, title, body, subject_id, semester, status, accepted_answer_id, answer_count, is_anonymous, public_author_id, is_hidden, created_at, embedding';

async function loadQuestion(id: number) {
  const supabase = await createClient();
  const { data } = await supabase.from('questions').select(QUESTION_COLUMNS).eq('id', id).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = Number((await params).id);
  const question = Number.isSafeInteger(id) ? await loadQuestion(id) : null;
  return { title: question?.title ?? 'Question' };
}

export default async function QuestionPage({ params, searchParams }: Props) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const { asked } = await searchParams;

  const [viewer, question, subjects] = await Promise.all([requireViewer(), loadQuestion(id), getSubjects()]);
  if (!question) notFound();

  const supabase = await createClient();
  const [{ data: isMine }, { data: answers }, related] = await Promise.all([
    supabase.rpc('is_my_question', { p_question_id: id }),
    supabase
      .from('answers')
      .select('id, author_id, body, is_accepted, is_faculty_verified, ai_assisted, upvotes, outdated_count, is_hidden, created_at, updated_at')
      .eq('question_id', id)
      .order('is_accepted', { ascending: false })
      .order('upvotes', { ascending: false })
      .order('created_at', { ascending: true }),
    question.embedding
      ? supabase.rpc('match_questions', { query_embedding: question.embedding, query_text: question.title, match_count: 4, exclude_id: id })
      : Promise.resolve({ data: [] }),
  ]);
  const answerList = answers ?? [];
  const answerIds = answerList.map((a) => a.id);
  const [{ data: votes }, { data: flags }, authors] = await Promise.all([
    answerIds.length ? supabase.from('answer_votes').select('answer_id').in('answer_id', answerIds) : Promise.resolve({ data: [] }),
    answerIds.length ? supabase.from('answer_outdated_flags').select('answer_id').in('answer_id', answerIds) : Promise.resolve({ data: [] }),
    getAuthors([question.public_author_id, ...answerList.map((a) => a.author_id)]),
  ]);
  const voted = new Set((votes ?? []).map((v) => v.answer_id));
  const flagged = new Set((flags ?? []).map((f) => f.answer_id));
  const subject = subjects.find((s) => s.id === question.subject_id);
  const canModerate = isMod(viewer.role);
  const canVerify = ['faculty', 'college_admin', 'super_admin'].includes(viewer.role);
  const editable = Boolean(isMine) && Date.now() - new Date(question.created_at).getTime() < 24 * 3600 * 1000;
  const relatedList = (related.data ?? []).filter((r) => r.answer_count > 0).slice(0, 3);

  return (
    <article className="space-y-6">
      {asked ? (
        <p role="status" className="animate-pop rounded-[var(--radius-card)] bg-good-soft px-4 py-3 text-good">
          Posted. {subject ? `Seniors who know ${subject.name} have been notified.` : 'Active seniors have been notified.'}
        </p>
      ) : null}

      <header>
        <div className="flex flex-wrap items-center gap-2">
          {subject ? <SubjectChip id={subject.id} name={subject.name} href={`/?subject=${subject.id}`} /> : null}
          {question.semester ? <span className="font-mono text-xs text-muted">Sem {question.semester}</span> : null}
          <StatusPill status={question.status} answerCount={question.answer_count} />
          {question.is_hidden ? (
            <Pill tone="warn">
              <EyeOff className="size-3" aria-hidden /> Hidden for review
            </Pill>
          ) : null}
        </div>
        <h1 className="mt-3 text-2xl font-bold sm:text-[28px]">{question.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <AuthorLine author={question.is_anonymous ? null : authors.get(question.public_author_id ?? '')} anonymous={question.is_anonymous} />
          <span className="font-mono text-xs">{timeAgo(question.created_at)}</span>
          {isMine && question.is_anonymous ? <Pill tone="indigo">You asked this anonymously</Pill> : null}
        </div>
        {question.body ? (
          <div className="mt-4">
            <Markdown>{question.body}</Markdown>
          </div>
        ) : null}
        <QuestionActions
          questionId={question.id}
          title={question.title}
          body={question.body ?? ''}
          isMine={Boolean(isMine)}
          canEdit={editable}
          canModerate={canModerate}
        />
      </header>

      <section aria-labelledby="answers-heading" className="stagger space-y-3">
        <h2 id="answers-heading" className="text-lg font-bold">
          {pluralize(answerList.length, 'answer')}
        </h2>
        {answerList.length === 0 ? (
          <EmptyState title="No answers yet">
            {subject ? `Seniors who know ${subject.name} have been notified.` : 'Seniors have been notified.'}
          </EmptyState>
        ) : (
          answerList.map((answer) => {
            const author = authors.get(answer.author_id);
            const isOwn = answer.author_id === viewer.id;
            return (
              <Card
                key={answer.id}
                id={`answer-${answer.id}`}
                className={cn(
                  'scroll-mt-20 p-4 sm:p-5',
                  answer.is_accepted && 'animate-pop border-l-4 border-good border-l-good bg-good-soft/60',
                )}
              >
                {answer.is_accepted ? (
                  <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-good">
                    <CircleCheck className="size-4" aria-hidden /> Accepted by asker
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <AuthorLine author={author ?? null} />
                  <span className="font-mono text-xs text-muted">Written {monthYear(answer.created_at)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {answer.is_faculty_verified ? (
                    <Pill tone="good">
                      <BadgeCheck className="size-3" aria-hidden /> Faculty verified
                    </Pill>
                  ) : null}
                  {answer.outdated_count >= 2 ? (
                    <Pill tone="warn">
                      <History className="size-3" aria-hidden /> May be outdated
                    </Pill>
                  ) : null}
                  {answer.ai_assisted ? (
                    <Pill tone="muted">
                      <WandSparkles className="size-3" aria-hidden /> AI-assisted
                    </Pill>
                  ) : null}
                  {answer.is_hidden ? <Pill tone="warn">Hidden for review</Pill> : null}
                </div>
                <div className="mt-3">
                  <Markdown>{answer.body}</Markdown>
                </div>
                <AnswerActions
                  answerId={answer.id}
                  body={answer.body}
                  authorName={author?.display_name ?? 'the senior'}
                  upvotes={answer.upvotes}
                  outdatedCount={answer.outdated_count}
                  voted={voted.has(answer.id)}
                  flagged={flagged.has(answer.id)}
                  accepted={answer.is_accepted}
                  facultyVerified={answer.is_faculty_verified}
                  isOwn={isOwn}
                  canAccept={Boolean(isMine) && !isOwn}
                  canModerate={canModerate}
                  canVerify={canVerify}
                />
              </Card>
            );
          })
        )}
        {answerList.length > 0 ? (
          <p className="text-xs text-muted">Accepted means it helped the asker. It is not official advice from the college.</p>
        ) : null}
      </section>

      {!isMine && question.status !== 'closed' ? (
        <section aria-labelledby="answer-heading" className="space-y-3">
          <h2 id="answer-heading" className="text-lg font-bold">
            Know the answer?
          </h2>
          <Card className="p-4 sm:p-5">
            <AnswerComposer questionId={question.id} />
          </Card>
        </section>
      ) : null}

      {relatedList.length > 0 ? (
        <section aria-labelledby="related-heading" className="space-y-2">
          <h2 id="related-heading" className="text-lg font-bold">
            Related questions
          </h2>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {relatedList.map((r) => (
                <li key={r.id}>
                  <Link href={`/q/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                    <span className="min-w-0 truncate font-semibold text-indigo">{r.title}</span>
                    <span className="shrink-0 text-sm text-muted">{pluralize(r.answer_count, 'answer')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ) : null}
    </article>
  );
}
