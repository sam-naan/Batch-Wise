import type { Metadata } from 'next';
import { LeaderboardView, type LeaderboardRow } from '@/components/leaderboard/leaderboard-view';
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
  return (
    <LeaderboardView
      rows={(data ?? []) as LeaderboardRow[]}
      scope={scope}
      deptId={deptId}
      departments={departments}
      semesterText={semesterLabel(currentSemesterKey())}
    />
  );
}
