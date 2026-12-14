import Link from 'next/link';
import { Building2, CalendarDays, CircleCheck, GraduationCap, Layers, Users, type LucideIcon } from 'lucide-react';
import { ConnectButton, type ConnectionState } from '@/components/network/connect-button';
import { ReportButton } from '@/components/qa/report-dialog';
import { Avatar } from '@/components/ui/avatar';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BatchChip, Pill, SubjectChip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ROLE_LABELS, type AppRole } from '@/lib/constants';
import { batchLabel, monthYear, pluralize, semesterLabel } from '@/lib/format';

export type ProfileStats = {
  points_all_time: number;
  points_semester: number;
  accepted_count: number;
  answer_count: number;
  question_count: number;
  semester_key: string;
};

export type ProfileViewProps = {
  profile: {
    id: string;
    display_name: string;
    join_year: number;
    role: AppRole;
    bio: string | null;
    avatar_path: string | null;
    public_roll_no: string | null;
    created_at: string;
  };
  department: { code: string; name: string } | null;
  semester: number | null;
  connections: number;
  connectionState: ConnectionState;
  stats: Partial<ProfileStats>;
  helps: { id: number; name: string }[];
  answers: { id: number; is_accepted: boolean; upvotes: number; created_at: string; question: { id: number; title: string } | null }[];
  own: boolean;
  collegeName: string;
};

export function ProfileView({ profile, department, semester, connections, connectionState, stats: s, helps, answers, own, collegeName }: ProfileViewProps) {
  const details: Array<{ icon: LucideIcon; label: string; value: string }> = [
    { icon: GraduationCap, label: 'Branch', value: department?.name ?? 'Not set' },
    { icon: CalendarDays, label: 'Semester', value: semester ? `Semester ${semester}` : profile.role === 'alumni' ? 'Alumni' : 'Not started' },
    { icon: Layers, label: 'Batch', value: batchLabel(profile.join_year, { alumni: profile.role === 'alumni' }) },
    { icon: Building2, label: 'College', value: collegeName },
    { icon: Users, label: 'Network', value: pluralize(connections, 'connection') },
  ];
  const stats4: Array<[number, string, string]> = [
    [s.points_semester ?? 0, s.semester_key ? `Points · ${semesterLabel(s.semester_key)}` : 'Points this semester', 'bg-indigo-soft text-indigo'],
    [s.points_all_time ?? 0, 'Points all time', 'bg-accent-soft text-ink'],
    [s.accepted_count ?? 0, 'Accepted answers', 'bg-good-soft text-good'],
    [s.answer_count ?? 0, 'Answers', 'bg-sky-soft text-deep'],
  ];

  return (
    <div className="space-y-5">
      <Card>
        <div aria-hidden className="brand-cover h-24 rounded-t-[calc(var(--radius-card)-1px)] sm:h-28" />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <Avatar id={profile.id} name={profile.display_name} path={profile.avatar_path} size={88} className="relative z-10 -mt-12 ring-4 ring-surface" />
            <div className="flex flex-wrap items-center gap-2 pt-3">
              {own ? (
                <>
                  <ButtonLink href="/network" variant="ghost" size="sm" icon={<Users className="size-4" aria-hidden />}>
                    My network
                  </ButtonLink>
                  <ButtonLink href="/settings" variant="ghost" size="sm">
                    Edit profile
                  </ButtonLink>
                </>
              ) : (
                <>
                  <ConnectButton profileId={profile.id} name={profile.display_name} initial={connectionState} />
                  <ReportButton targetType="profile" targetId={profile.id} compact />
                </>
              )}
            </div>
          </div>
          <div className="mt-3 min-w-0">
            <h1 className="text-2xl font-bold sm:text-3xl">{profile.display_name}</h1>
            <p className="mt-0.5 text-muted">
              {[department?.name, semester ? `Semester ${semester}` : null].filter(Boolean).join(' · ') || ROLE_LABELS[profile.role]}
            </p>
            {own ? (
              <Link href="/network" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-indigo hover:underline">
                <Users className="size-4" aria-hidden /> {pluralize(connections, 'connection')}
              </Link>
            ) : (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-indigo">
                <Users className="size-4" aria-hidden /> {pluralize(connections, 'connection')}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <BatchChip joinYear={profile.join_year} alumni={profile.role === 'alumni'} />
              {department ? <Pill tone="indigo">{department.code}</Pill> : null}
              {profile.role !== 'student' && profile.role !== 'alumni' ? <Pill tone="accent">{ROLE_LABELS[profile.role]}</Pill> : null}
              {profile.public_roll_no ? <span className="font-mono text-xs text-muted">USN {profile.public_roll_no}</span> : null}
            </div>
            {profile.bio ? <p className="mt-4 max-w-prose leading-relaxed">{profile.bio}</p> : null}
          </div>
        </div>
      </Card>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats4.map(([value, label, tone]) => (
          <div key={label} className={`rounded-[var(--radius-card)] px-4 py-3.5 ${tone}`}>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{value}</dd>
            <dt className="mt-0.5 text-xs leading-tight opacity-80">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-lg font-bold">About</h2>
          <dl className="mt-3 space-y-3">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-soft text-indigo">
                  <Icon className="size-4" strokeWidth={1.9} aria-hidden />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted">Member since {monthYear(profile.created_at)}</p>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-bold">Can help with</h2>
          {helps.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {helps.map((h) => (
                <SubjectChip key={h.id} id={h.id} name={h.name} href={`/?subject=${h.id}`} />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-muted">
              {own ? (
                <Link href="/settings#subjects" className="text-indigo underline">
                  Add subjects you can help with
                </Link>
              ) : (
                'No subjects listed yet.'
              )}
            </p>
          )}
        </Card>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Top answers</h2>
        {answers.length === 0 ? (
          <EmptyState title="No answers yet">{own ? 'Check For you for questions that need your help.' : undefined}</EmptyState>
        ) : (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {answers.map((a) =>
                a.question ? (
                  <li key={a.id}>
                    <Link href={`/q/${a.question.id}#answer-${a.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                      {a.is_accepted ? <CircleCheck className="size-5 shrink-0 text-good" aria-label="Accepted" /> : <span className="size-5 shrink-0" />}
                      <span className="min-w-0 flex-1 truncate">{a.question.title}</span>
                      <span className="shrink-0 font-mono text-xs text-muted">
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
