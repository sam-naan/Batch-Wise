import Link from 'next/link';
import { Crown, Trophy } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Card, PageHeader } from '@/components/ui/card';
import { BatchChip } from '@/components/ui/chip';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/empty-state';

export type LeaderboardRow = {
  rank: number;
  profile_id: string;
  display_name: string;
  join_year: number;
  role: string;
  department_code: string | null;
  avatar_path: string | null;
  points: number;
  accepted_count: number;
  is_me: boolean;
};

/** One step of the podium. The winner is taller and carries the brand gradient. */
function PodiumStep({ row, place }: { row: LeaderboardRow; place: 1 | 2 | 3 }) {
  const first = place === 1;
  return (
    <li className={cn('flex min-w-0 flex-col', first ? 'order-2' : place === 2 ? 'order-1' : 'order-3')}>
      <Link
        href={`/profile/${row.profile_id}`}
        className={cn(
          'tile-interactive relative flex flex-1 flex-col items-center rounded-[var(--radius-card)] px-2 pb-4 text-center',
          first ? 'brand-cover pt-6 sm:pt-7' : 'tile pt-5',
          !first && 'mt-6 sm:mt-8',
          row.is_me && !first && 'ring-2 ring-indigo',
        )}
      >
        <span
          className={cn(
            'absolute top-2 left-2 inline-flex size-7 items-center justify-center rounded-full text-sm font-bold shadow-sm',
            first ? 'bg-accent text-accent-ink' : place === 2 ? 'bg-sky text-white' : 'bg-accent-soft text-ink',
          )}
          aria-label={`Rank ${place}`}
        >
          {first ? <Crown className="size-4" aria-hidden /> : place}
        </span>
        <Avatar id={row.profile_id} name={row.display_name} path={row.avatar_path} size={first ? 64 : 52} className="ring-2 ring-white/70" />
        <span className={cn('mt-2 w-full truncate text-sm font-bold sm:text-base', first ? 'text-white' : 'text-ink')}>
          {row.display_name}
        </span>
        <span className={cn('text-xs', first ? 'text-white/70' : 'text-muted')}>
          {row.department_code ?? '—'} · &apos;{String(row.join_year).slice(-2)}
        </span>
        <span className={cn('mt-2 font-display font-extrabold tabular-nums', first ? 'text-3xl text-white' : 'text-2xl text-indigo')}>
          {row.points}
        </span>
        <span className={cn('text-[11px] tracking-wide uppercase', first ? 'text-white/70' : 'text-muted')}>points</span>
      </Link>
    </li>
  );
}

export function LeaderboardView({
  rows,
  scope,
  deptId,
  departments,
  semesterText,
}: {
  rows: LeaderboardRow[];
  scope: 'semester' | 'all';
  deptId?: number;
  departments: { id: number; code: string }[];
  semesterText: string;
}) {
  const podium = rows.slice(0, 3);
  const rest = rows.filter((r) => !podium.includes(r) && r.rank <= 20);
  const me = rows.find((r) => r.is_me);
  const outside = me && !podium.includes(me) && !rest.includes(me) ? me : undefined;

  const href = (next: { scope?: string; dept?: number | null }) => {
    const q = new URLSearchParams();
    q.set('scope', next.scope ?? scope);
    const d = next.dept === undefined ? deptId : next.dept;
    if (d) q.set('dept', String(d));
    return `/leaderboard?${q.toString()}`;
  };

  const chip = (active: boolean) =>
    cn(
      'rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors',
      active ? 'border-indigo bg-indigo-soft font-bold text-indigo' : 'border-line bg-surface hover:bg-surface-2',
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leaderboard"
        description={
          scope === 'semester'
            ? `Seniors who helped most in ${semesterText}. The top 3 earn the Top Mentor badge.`
            : 'All-time helpful answers.'
        }
      />

      <div className="space-y-3">
        <nav aria-label="Period" className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-surface-2 p-1 sm:inline-grid sm:w-72">
          {(
            [
              ['semester', 'This semester'],
              ['all', 'All time'],
            ] as const
          ).map(([value, label]) => (
            <Link
              key={value}
              href={href({ scope: value })}
              aria-current={scope === value ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-1.5 text-center text-sm transition-colors',
                scope === value ? 'bg-surface font-bold text-indigo shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Branch" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          <Link href={href({ dept: null })} aria-current={!deptId ? 'true' : undefined} className={chip(!deptId)}>
            All branches
          </Link>
          {departments.map((d) => (
            <Link key={d.id} href={href({ dept: d.id })} aria-current={deptId === d.id ? 'true' : undefined} className={chip(deptId === d.id)}>
              {d.code}
            </Link>
          ))}
        </nav>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No points yet">Answers accepted by juniors earn 10 points. Be the first on the board.</EmptyState>
      ) : (
        <>
          {me ? (
            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-indigo/30 bg-indigo-soft px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-indigo font-display text-lg font-bold text-bg">
                  {me.rank}
                </span>
                <div>
                  <p className="font-bold">Your rank</p>
                  <p className="text-sm text-muted">{me.accepted_count} accepted answers</p>
                </div>
              </div>
              <p className="text-right">
                <span className="font-display text-2xl font-extrabold text-indigo tabular-nums">{me.points}</span>
                <span className="block text-xs text-muted">points</span>
              </p>
            </div>
          ) : null}

          <ol className="grid grid-cols-3 items-stretch gap-2.5 sm:gap-4">
            {podium.map((row, i) => (
              <PodiumStep key={row.profile_id} row={row} place={(i + 1) as 1 | 2 | 3} />
            ))}
          </ol>

          {rest.length || outside ? (
            <Card className="overflow-hidden">
              <ol className="divide-y divide-line">
                {[...rest, ...(outside ? [outside] : [])].map((row) => (
                  <li key={row.profile_id} className={cn('flex items-center gap-3 px-4 py-3', row.is_me && 'bg-indigo-soft')}>
                    <span className="w-7 shrink-0 text-center font-display text-lg font-bold text-muted tabular-nums">{row.rank}</span>
                    <Avatar id={row.profile_id} name={row.display_name} path={row.avatar_path} size={40} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/profile/${row.profile_id}`} className="block truncate font-bold hover:underline">
                        {row.display_name}
                        {row.is_me ? <span className="font-normal text-muted"> (you)</span> : null}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <BatchChip joinYear={row.join_year} alumni={row.role === 'alumni'} />
                        {row.department_code ? <span>{row.department_code}</span> : null}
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
          ) : null}
        </>
      )}

      <p className="flex items-start gap-2 text-sm text-muted">
        <Trophy className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        <span>
          +10 for an accepted answer, +1 per upvote (max 20 a day), +5 when faculty verify. Batchmates can&apos;t award each other
          points.
        </span>
      </p>
    </div>
  );
}
