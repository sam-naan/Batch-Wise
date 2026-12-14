import Link from 'next/link';
import { QuestionCard } from '@/components/qa/question-card';
import { HomeBanner } from '@/components/home-banner';
import { SearchBar } from '@/components/search-bar';
import { ButtonLink } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/empty-state';
import { currentSemester } from '@/lib/format';
import { getAuthors, getSubjects, getVisibleSubjects, PAGE_SIZE } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

type Params = { q?: string; subject?: string; status?: string; semester?: string; page?: string };

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'unanswered', label: 'Unanswered' },
  { value: 'open', label: 'Open' },
  { value: 'solved', label: 'Solved' },
];

function hrefWith(params: Params, patch: Partial<Params>) {
  const next = new URLSearchParams();
  Object.entries({ ...params, ...patch }).forEach(([k, v]) => {
    if (v && k !== 'page') next.set(k, v);
  });
  if (patch.page) next.set('page', patch.page);
  const qs = next.toString();
  return qs ? `/?${qs}` : '/';
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const subjectId = Number(params.subject) || undefined;
  const semester = Number(params.semester) || undefined;
  const status = STATUS_FILTERS.some((s) => s.value === params.status) ? params.status : undefined;

  const supabase = await createClient();
  const [viewer, subjects, visibleSubjects, { data: questions, error }] = await Promise.all([
    requireViewer(),
    getSubjects(),
    getVisibleSubjects(),
    supabase.rpc('search_questions', {
      p_q: params.q?.slice(0, 200) || undefined,
      p_subject_id: subjectId,
      p_semester: semester,
      p_status: status || undefined,
      p_limit: PAGE_SIZE + 1,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
  ]);
  const rows = (questions ?? []).slice(0, PAGE_SIZE);
  const hasMore = (questions ?? []).length > PAGE_SIZE;
  const authors = await getAuthors(rows.map((r) => r.public_author_id));
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));
  const filtered = Boolean(params.q || subjectId || semester || status);

  return (
    <div className="space-y-5">
      {page === 1 && !filtered ? (
        <HomeBanner
          name={viewer.display_name}
          branch={viewer.department?.name}
          semester={currentSemester(viewer.join_year, { alumni: viewer.role === 'alumni' })}
        />
      ) : null}
      <SearchBar
        q={params.q ?? ''}
        subject={params.subject ?? ''}
        semester={params.semester ?? ''}
        status={status ?? ''}
        subjects={visibleSubjects}
        currentSemester={currentSemester(viewer.join_year, { alumni: viewer.role === 'alumni' })}
      />

      <nav aria-label="Filter by status" className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((f) => {
          const active = (status ?? '') === f.value;
          return (
            <Link
              key={f.value}
              href={hrefWith(params, { status: f.value || undefined, page: undefined })}
              aria-current={active ? 'true' : undefined}
              className={cn(
                'rounded-full border px-3 py-1 text-sm whitespace-nowrap',
                active ? 'border-indigo bg-indigo-soft font-semibold text-indigo' : 'border-line bg-surface hover:bg-surface-2',
              )}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      <section aria-labelledby="questions-heading" className="stagger space-y-3">
        <h1 id="questions-heading" className="sr-only">
          {params.q ? `Results for ${params.q}` : 'Recent questions'}
        </h1>
        {error ? (
          <EmptyState title="Couldn't load questions">Please refresh the page.</EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState
            title={filtered ? 'No questions match yet' : 'No questions yet'}
            action={<ButtonLink href="/ask">Ask the first question</ButtonLink>}
          >
            {filtered ? 'Try different words, or ask it. Seniors who know the subject will be notified.' : 'Seniors are waiting to help.'}
          </EmptyState>
        ) : (
          rows.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              subjectName={q.subject_id ? subjectNames.get(q.subject_id) : undefined}
              author={q.is_anonymous ? null : (authors.get(q.public_author_id) ?? null)}
            />
          ))
        )}
      </section>

      {page > 1 || hasMore ? (
        <div className="flex justify-between">
          {page > 1 ? (
            <ButtonLink variant="ghost" href={hrefWith(params, { page: String(page - 1) })}>
              Newer
            </ButtonLink>
          ) : (
            <span />
          )}
          {hasMore ? (
            <ButtonLink variant="ghost" href={hrefWith(params, { page: String(page + 1) })}>
              Older
            </ButtonLink>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
