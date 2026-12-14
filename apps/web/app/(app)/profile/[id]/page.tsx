import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CircleCheck } from 'lucide-react';
import { ConnectButton, type ConnectionState } from '@/components/network/connect-button';
import { ReportButton } from '@/components/qa/report-dialog';
import { Avatar } from '@/components/ui/avatar';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BatchChip, Pill, SubjectChip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ROLE_LABELS } from '@/lib/constants';
import { currentSemester, monthYear, pluralize, semesterLabel } from '@/lib/format';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Profile' };

type Stats = {
  points_all_time: number;
  points_semester: number;
  accepted_count: number;
  answer_count: number;
  question_count: number;
  semester_key: string;
};

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireViewer();
  const supabase = await createClient();
  const own = id === viewer.id;
  const [{ data: profile }, { data: stats }, { data: subjects }, { data: answers }, { data: connectionCount }, { data: connectionState }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, display_name, join_year, role, bio, avatar_path, public_roll_no, department_id, created_at')
      .eq('id', id)
      .maybeSingle(),
    supabase.rpc('get_profile_stats', { p_profile: id }),
    supabase.from('profile_subjects').select('can_help, subject:subjects(id, name)').eq('profile_id', id),
    supabase
      .from('answers')
      .select('id, is_accepted, upvotes, created_at, question:questions!answers_question_id_fkey(id, title)')
      .eq('author_id', id)
      .order('is_accepted', { ascending: false })
      .order('upvotes', { ascending: false })
      .limit(10),
    supabase.rpc('connection_count', { p_profile: id }),
    own ? Promise.resolve({ data: 'none' as string }) : supabase.rpc('get_connection_state', { p_profile: id }),
  ]);
  if (!profile) notFound();
  const { data: department } = profile.department_id
    ? await supabase.from('departments').select('code, name').eq('id', profile.department_id).maybeSingle()
    : { data: null };
  const s = (stats ?? {}) as Partial<Stats>;
  const helps = (subjects ?? []).filter((x) => x.can_help && x.subject);
  const semester = currentSemester(profile.join_year, { alumni: profile.role === 'alumni' });
  const connections = connectionCount ?? 0;

  return (
    <div className="space-y-6">
      <Card>
        <div aria-hidden className="brand-cover h-24 rounded-t-[calc(var(--radius-card)-1px)] sm:h-28" />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar id={profile.id} name={profile.display_name} path={profile.avatar_path} size={84} className="relative z-10 -mt-11 ring-4 ring-surface" />
          <div className="min-w-0 flex-1 pt-2">
            <h1 className="text-2xl font-bold">{profile.display_name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <BatchChip joinYear={profile.join_year} alumni={profile.role === 'alumni'} />
              {department ? <Pill tone="indigo">{department.name}</Pill> : null}
              {semester ? <Pill tone="accent">Semester {semester}</Pill> : null}
              {profile.role !== 'student' && profile.role !== 'alumni' ? <Pill tone="indigo">{ROLE_LABELS[profile.role]}</Pill> : null}
              {profile.public_roll_no ? <span className="font-mono text-xs text-muted">USN {profile.public_roll_no}</span> : null}
            </div>
            <p className="mt-2 text-sm text-muted">
              {own ? (
                <Link href="/network" className="hover:underline">
                  {pluralize(connections, 'connection')}
                </Link>
              ) : (
                pluralize(connections, 'connection')
              )}
            </p>
            {profile.bio ? <p className="mt-3 max-w-prose">{profile.bio}</p> : null}
          </div>
          {own ? (
            <ButtonLink href="/settings" variant="ghost" size="sm">
              Edit profile
            </ButtonLink>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <ConnectButton profileId={profile.id} name={profile.display_name} initial={(connectionState ?? 'none') as ConnectionState} />
              <ReportButton targetType="profile" targetId={profile.id} compact />
            </div>
          )}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [s.points_semester ?? 0, s.semester_key ? `Points · ${semesterLabel(s.semester_key)}` : 'Points this semester', 'bg-indigo-soft text-indigo'],
            [s.points_all_time ?? 0, 'Points all time', 'bg-accent-soft text-ink'],
            [s.accepted_count ?? 0, 'Accepted answers', 'bg-good-soft text-good'],
            [s.answer_count ?? 0, 'Answers', 'bg-sky-soft text-deep'],
          ].map(([value, label, tone]) => (
            <div key={String(label)} className={`rounded-[var(--radius-control)] px-3 py-2.5 ${tone}`}>
              <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
              <dt className="text-xs opacity-80">{label}</dt>
            </div>
          ))}
        </dl>
        </div>
      </Card>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Can help with</h2>
        {helps.length ? (
          <div className="flex flex-wrap gap-2">
            {helps.map((h) => (
              <SubjectChip key={h.subject!.id} id={h.subject!.id} name={h.subject!.name} href={`/?subject=${h.subject!.id}`} />
            ))}
          </div>
        ) : (
          <p className="text-muted">{own ? <Link href="/settings#subjects" className="text-indigo underline">Add subjects you can help with</Link> : 'No subjects listed yet.'}</p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Top answers</h2>
        {(answers ?? []).length === 0 ? (
          <EmptyState title="No answers yet">{own ? 'Check For you for questions that need your help.' : undefined}</EmptyState>
        ) : (
          <Card className="overflow-hidden">
            <ul>
              {(answers ?? []).map((a, i) =>
                a.question ? (
                  <li key={a.id} className={i > 0 ? 'border-t border-line' : ''}>
                    <Link href={`/q/${a.question.id}#answer-${a.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                      {a.is_accepted ? <CircleCheck className="size-5 shrink-0 text-good" aria-label="Accepted" /> : <span className="size-5 shrink-0" />}
                      <span className="min-w-0 flex-1 truncate">{a.question.title}</span>
                      <span className="font-mono text-xs text-muted">
                        ▲{a.upvotes} · {monthYear(a.created_at)}
                      </span>
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
