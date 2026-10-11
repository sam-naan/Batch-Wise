import type { Metadata } from 'next';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { buttonClasses } from '@/components/ui/button';
import { Card, PageHeader } from '@/components/ui/card';
import { BatchChip, Pill } from '@/components/ui/chip';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/field';
import { semesterLabel } from '@/lib/format';
import { getDepartments } from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Leaderboard' };

type Params = { scope?: string; dept?: string };

function currentSemesterKey(now = new Date()) {
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  return `${ist.getFullYear()}-${ist.getMonth() >= 6 ? 'ODD' : 'EVEN'}`;
}

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const scope = params.scope === 'all' ? 'all' : 'semester';
  const deptId = Number(params.dept) || undefined;
  const supabase = await createClient();
  const [departments, { data }] = await Promise.all([
    getDepartments(),
    supabase.rpc('get_leaderboard', { p_scope: scope, p_department_id: deptId, p_limit: 20 }),
  ]);
  const rows = data ?? [];
  const top = rows.filter((r) => r.rank <= 20);
  const me = rows.find((r) => r.is_me && r.rank > 20);
  const tab = (value: string, label: string) => (
    <Link
      href={`/leaderboard?scope=${value}${deptId ? `&dept=${deptId}` : ''}`}
      aria-current={scope === value ? 'page' : undefined}
      className={cn('rounded-md px-3 py-1.5 text-sm', scope === value ? 'bg-surface font-bold shadow-sm' : 'text-muted hover:text-ink')}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Leaderboard"
        description={
          scope === 'semester'
            ? `Seniors who helped most in ${semesterLabel(currentSemesterKey())}. Top 3 earn the Top Mentor badge.`
            : 'All-time helpful answers.'
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Period" className="flex gap-1 rounded-lg bg-surface-2 p-1">
          {tab('semester', 'This semester')}
          {tab('all', 'All time')}
        </nav>
        <form action="/leaderboard" className="flex gap-2">
          <input type="hidden" name="scope" value={scope} />
          <Select name="dept" defaultValue={params.dept ?? ''} aria-label="Department" className="h-9 w-auto text-sm">
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code}
              </option>
            ))}
          </Select>
          <button type="submit" className={buttonClasses('ghost', 'sm')}>
            Filter
          </button>
        </form>
      </div>

      {top.length === 0 ? (
        <EmptyState title="No points yet">Answers accepted by juniors earn 10 points. Be the first on the board.</EmptyState>
      ) : (
        <Card className="overflow-hidden">
          <ol className="stagger">
            {[...top, ...(me ? [me] : [])].map((row, i) => (
              <li
                key={row.profile_id}
                className={cn(
                  'flex items-center gap-3 border-line px-4 py-3',
                  i > 0 && 'border-t',
                  row.is_me && 'bg-indigo-soft',
                  me && row === me && 'border-t-2 border-dashed',
                )}
              >
                <span className="w-8 shrink-0 text-center font-display text-xl font-bold tabular-nums">{row.rank}</span>
                <Avatar id={row.profile_id} name={row.display_name} path={row.avatar_path} size={36} />
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${row.profile_id}`} className="block truncate font-bold hover:underline">
                    {row.display_name}
                    {row.is_me ? <span className="font-normal text-muted"> (you)</span> : null}
                  </Link>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <BatchChip joinYear={row.join_year} alumni={row.role === 'alumni'} />
                    {row.department_code ? <span className="font-mono text-xs text-muted">{row.department_code}</span> : null}
                    {scope === 'semester' && row.rank <= 3 ? (
                      <Pill tone="accent">
                        <Trophy className="size-3" aria-hidden /> Top Mentor
                      </Pill>
                    ) : null}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-bold tabular-nums">{row.points}</div>
                  <div className="text-xs text-muted">{row.accepted_count} accepted</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}
      <p className="mt-4 text-sm text-muted">
        +10 for an accepted answer, +1 per upvote (max 20 a day), +5 when faculty verify. Batchmates can&apos;t award each
        other points.
      </p>
    </>
  );
}
