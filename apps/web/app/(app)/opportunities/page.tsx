import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, ExternalLink } from 'lucide-react';
import { AuthorLine } from '@/components/qa/author-line';
import { ReportButton } from '@/components/qa/report-dialog';
import { DeleteOpportunity } from '@/components/opportunities/delete-opportunity';
import { OpportunityForm } from '@/components/opportunities/opportunity-form';
import { buttonClasses } from '@/components/ui/button';
import { Card, PageHeader } from '@/components/ui/card';
import { Pill } from '@/components/ui/chip';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/empty-state';
import { Markdown } from '@/components/ui/markdown';
import { isMod, OPP_TYPE_LABELS, type OppType } from '@/lib/constants';
import { formatDate, timeAgo } from '@/lib/format';
import { getAuthors, getDepartments } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Opportunities' };

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const activeType = type && type in OPP_TYPE_LABELS ? (type as OppType) : undefined;
  const viewer = await requireViewer();
  const supabase = await createClient();
  let query = supabase
    .from('opportunities')
    .select('id, author_id, type, title, body, apply_url, deadline, department_id, expires_at, is_hidden, created_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(50);
  if (activeType) query = query.eq('type', activeType);
  const [departments, { data }] = await Promise.all([getDepartments(), query]);
  const rows = data ?? [];
  const authors = await getAuthors(rows.map((r) => r.author_id));
  const deptCodes = new Map(departments.map((d) => [d.id, d.code]));

  return (
    <>
      <PageHeader title="Opportunities" description="Referrals, hackathon teams, club recruitment and more from your college." />
      <div className="mb-4">
        <OpportunityForm departments={departments} />
      </div>
      <nav aria-label="Filter by type" className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {[['', 'All'], ...Object.entries(OPP_TYPE_LABELS)].map(([value, label]) => (
          <Link
            key={value}
            href={value ? `/opportunities?type=${value}` : '/opportunities'}
            aria-current={(activeType ?? '') === value ? 'true' : undefined}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm whitespace-nowrap',
              (activeType ?? '') === value ? 'border-indigo bg-indigo-soft font-bold text-indigo' : 'border-line bg-surface hover:bg-surface-2',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState title="No open opportunities">Seniors and alumni post referrals and team calls here.</EmptyState>
      ) : (
        <div className="stagger space-y-3">
          {rows.map((o) => {
            const own = o.author_id === viewer.id;
            return (
              <Card key={o.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="indigo">{OPP_TYPE_LABELS[o.type]}</Pill>
                  {o.department_id ? <span className="font-mono text-xs text-muted">{deptCodes.get(o.department_id)}</span> : null}
                  {o.is_hidden ? <Pill tone="warn">Hidden for review</Pill> : null}
                  <span className="font-mono text-xs text-muted">{timeAgo(o.created_at)}</span>
                </div>
                <h2 className="mt-2 font-sans text-lg font-bold">{o.title}</h2>
                {o.body ? (
                  <div className="mt-2">
                    <Markdown>{o.body}</Markdown>
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  {o.deadline ? (
                    <span className="inline-flex items-center gap-1 text-warn">
                      <CalendarClock className="size-4" aria-hidden /> Apply by {formatDate(o.deadline)}
                    </span>
                  ) : (
                    <span className="text-muted">Open until {formatDate(o.expires_at)}</span>
                  )}
                  {o.apply_url ? (
                    <a href={o.apply_url} target="_blank" rel="nofollow noopener noreferrer ugc" className={buttonClasses('ghost', 'sm')}>
                      Apply <ExternalLink className="size-4" aria-hidden />
                    </a>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <AuthorLine author={authors.get(o.author_id) ?? null} size={24} />
                  <div className="flex">
                    {own || isMod(viewer.role) ? <DeleteOpportunity id={o.id} /> : null}
                    {!own ? <ReportButton targetType="opportunity" targetId={String(o.id)} /> : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
