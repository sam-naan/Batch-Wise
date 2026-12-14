import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { Pill, StatusPill, SubjectChip } from '@/components/ui/chip';
import { timeAgo } from '@/lib/format';
import type { AuthorSummary } from '@/lib/queries';
import { AuthorLine } from './author-line';

export type QuestionListItem = {
  id: number;
  title: string;
  excerpt?: string | null;
  subject_id: number | null;
  semester: number | null;
  status: 'open' | 'solved' | 'closed';
  answer_count: number;
  is_anonymous: boolean;
  public_author_id?: string | null;
  created_at: string;
  routed?: boolean;
};

const STATUS_STRIPE = { solved: 'border-l-good', closed: 'border-l-line', open: 'border-l-sky' } as const;

export function QuestionCard({
  question,
  subjectName,
  author,
}: {
  question: QuestionListItem;
  subjectName?: string;
  author?: AuthorSummary | null;
}) {
  return (
    <Card
      className={cn(
        'tile-interactive spotlight relative border-l-4 p-4 focus-within:border-indigo sm:p-5',
        question.status === 'open' && question.answer_count === 0 ? 'border-l-accent' : STATUS_STRIPE[question.status],
      )}
    >
      <h2 className="font-sans text-base leading-snug font-bold">
        <Link href={`/q/${question.id}`} className="after:absolute after:inset-0 after:content-['']">
          {question.title}
        </Link>
      </h2>
      {question.excerpt ? <p className="mt-1 line-clamp-2 text-sm text-muted">{question.excerpt}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        {question.routed ? <Pill tone="accent">Asked for you</Pill> : null}
        {subjectName ? <SubjectChip name={subjectName} id={question.subject_id ?? undefined} /> : null}
        {question.semester ? <span className="font-mono text-xs">Sem {question.semester}</span> : null}
        <StatusPill status={question.status} answerCount={question.answer_count} />
        <span className="inline-flex items-center gap-1 text-xs">
          <MessageSquare className="size-3.5" aria-hidden />
          {question.answer_count}
        </span>
        <span className="font-mono text-xs">{timeAgo(question.created_at)}</span>
      </div>
      {author !== undefined ? (
        <div className="relative z-10 mt-3 w-fit">
          <AuthorLine author={author} anonymous={question.is_anonymous} size={24} />
        </div>
      ) : null}
    </Card>
  );
}
