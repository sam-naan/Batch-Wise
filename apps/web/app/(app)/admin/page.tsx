import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DepartmentForm, SubjectForm } from '@/components/admin/catalog-forms';
import { RoleManager } from '@/components/admin/role-manager';
import { RosterImport } from '@/components/admin/roster-import';
import { RosterList } from '@/components/admin/roster-list';
import { RosterManualAdd } from '@/components/admin/roster-manual';
import { Card, PageHeader } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { isAdmin } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { getDepartments, getSubjects } from '@/lib/queries';
import { requireFreshViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Admin' };

type Stats = Record<string, number | null>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ roster?: string }> }) {
  const { roster: rosterSearch } = await searchParams;
  const viewer = await requireFreshViewer();
  if (!isAdmin(viewer.role)) redirect('/');
  const supabase = await createClient();
  const [{ data: statsData }, departments, subjects, { data: audit }, { data: roster }] = await Promise.all([
    supabase.rpc('get_admin_stats'),
    getDepartments(),
    getSubjects(),
    supabase.from('audit_log').select('id, action, target, created_at').order('created_at', { ascending: false }).limit(15),
    supabase.rpc('get_roster_page', { p_search: rosterSearch?.slice(0, 60) || undefined, p_limit: 30 }),
  ]);
  const s = (statsData ?? {}) as Stats;
  const activationPct = s.roster_total ? Math.round(((s.activated ?? 0) / s.roster_total) * 100) : 0;
  const tiles: Array<{ label: string; value: string; target?: string; good?: boolean }> = [
    { label: 'Activated', value: `${s.activated ?? 0} / ${s.roster_total ?? 0}`, target: '≥ 60%', good: activationPct >= 60 },
    { label: 'Weekly active', value: String(s.weekly_active ?? 0) },
    { label: 'Questions (7 days)', value: String(s.questions_7d ?? 0) },
    { label: 'Answers (7 days)', value: String(s.answers_7d ?? 0) },
    { label: 'Answered within 24 h', value: s.answered_within_24h_pct == null ? '—' : `${s.answered_within_24h_pct}%`, target: '≥ 70%', good: (s.answered_within_24h_pct ?? 0) >= 70 },
    { label: 'Accepted-answer rate', value: s.accepted_pct == null ? '—' : `${s.accepted_pct}%`, target: '≥ 50%', good: (s.accepted_pct ?? 0) >= 50 },
    { label: 'Seniors answering (30 d)', value: String(s.seniors_answering ?? 0) },
    { label: 'Open reports', value: String(s.open_reports ?? 0), target: (s.urgent_reports_over_4h ?? 0) > 0 ? `${s.urgent_reports_over_4h} urgent over 4 h` : undefined, good: !(s.urgent_reports_over_4h ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Admin console" description={viewer.college.name} />

      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="mb-3 text-lg font-bold">
          Pilot metrics
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((t) => (
            <Card key={t.label} className="p-3">
              <dt className="text-xs text-muted">{t.label}</dt>
              <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{t.value}</dd>
              {t.target ? <dd className={cn('text-xs', t.good ? 'text-good' : 'text-warn')}>{t.target}</dd> : null}
            </Card>
          ))}
        </dl>
      </section>

      <Card className="space-y-5 p-5" id="roster">
        <div>
          <h2 className="mb-1 text-lg font-bold">Students</h2>
          <p className="text-sm text-muted">
            Only students listed here can activate. They enter their USN, confirm this email with a code, and set their own
            password.
          </p>
        </div>
        <section className="space-y-3">
          <h3 className="font-sans font-bold">Import a CSV</h3>
          <RosterImport />
        </section>
        <section className="space-y-3 border-t border-line pt-5">
          <h3 className="font-sans font-bold">Add one student</h3>
          <RosterManualAdd />
        </section>
        <section className="space-y-3 border-t border-line pt-5">
          <h3 className="font-sans font-bold">Roster</h3>
          <RosterList rows={roster ?? []} search={rosterSearch} />
        </section>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-bold">Departments</h2>
        <DepartmentForm collegeId={viewer.college.id} departments={departments} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-bold">Subjects and topics</h2>
        <SubjectForm collegeId={viewer.college.id} departments={departments} subjects={subjects} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-1 text-lg font-bold">Roles</h2>
        <p className="mb-4 text-sm text-muted">Appoint moderators (trusted seniors, club leads) and faculty. Changes are logged.</p>
        <RoleManager viewerId={viewer.id} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-lg font-bold">Recent activity</h2>
        {(audit ?? []).length === 0 ? (
          <p className="text-muted">Nothing yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {(audit ?? []).map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-2">
                <span>
                  <span className="font-mono">{a.action}</span>
                  {a.target ? <span className="text-muted"> · {a.target}</span> : null}
                </span>
                <span className="font-mono text-xs whitespace-nowrap text-muted">{timeAgo(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
