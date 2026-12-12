import type { Metadata } from 'next';
import { ProfileForm } from '@/components/settings/profile-form';
import { SubjectsForm } from '@/components/settings/subjects-form';
import { ThemePicker } from '@/components/settings/theme-picker';
import { SignOutButton } from '@/components/shell/sign-out-button';
import { Card, PageHeader } from '@/components/ui/card';
import { BatchChip } from '@/components/ui/chip';
import { ROLE_LABELS } from '@/lib/constants';
import { currentSemester } from '@/lib/format';
import { getVisibleSubjects } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const viewer = await requireViewer();
  const supabase = await createClient();
  const [subjects, { data: mine }] = await Promise.all([
    getVisibleSubjects(),
    supabase.from('profile_subjects').select('subject_id, can_help').eq('profile_id', viewer.id),
  ]);
  const initial = Object.fromEntries((mine ?? []).map((m) => [m.subject_id, m.can_help ? 'help' : 'took'])) as Record<
    number,
    'took' | 'help'
  >;

  const semester = currentSemester(viewer.join_year, { alumni: viewer.role === 'alumni' });

  return (
    <div className="space-y-6">
      {welcome ? (
        <div className="rounded-[var(--radius-card)] border border-good/30 bg-good-soft p-4">
          <h1 className="text-xl font-bold">Welcome to Batch Wise, {viewer.display_name.split(' ')[0]}!</h1>
          <p className="mt-1">Two quick steps: check your profile, then pick the subjects you took and can help with.</p>
        </div>
      ) : (
        <PageHeader title="Settings" />
      )}

      <Card className="p-5">
        <h2 className="text-lg font-bold">Your account</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">College</dt>
            <dd className="font-bold">{viewer.college.name}</dd>
          </div>
          <div>
            <dt className="text-muted">USN</dt>
            <dd className="font-mono">{viewer.roll_no}</dd>
          </div>
          <div>
            <dt className="text-muted">Batch</dt>
            <dd>
              <BatchChip joinYear={viewer.join_year} alumni={viewer.role === 'alumni'} />
            </dd>
          </div>
          <div>
            <dt className="text-muted">Branch</dt>
            <dd>{viewer.department?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted">Semester</dt>
            <dd>{semester ? `Semester ${semester}` : '—'}</dd>
          </div>
          <div>
            <dt className="text-muted">Role</dt>
            <dd>{ROLE_LABELS[viewer.role]}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">Batch, branch and semester come from your USN on the college list. Ask your department coordinator to fix mistakes.</p>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-bold">Profile</h2>
        <ProfileForm
          id={viewer.id}
          displayName={viewer.display_name}
          bio={viewer.bio ?? ''}
          showRollNo={viewer.show_roll_no}
          rollNo={viewer.roll_no}
          avatarPath={viewer.avatar_path}
        />
      </Card>

      <Card className="p-5" id="subjects">
        <h2 className="text-lg font-bold">Subjects</h2>
        <p className="mt-1 mb-4 text-sm text-muted">Showing {viewer.department?.name ? `${viewer.department.name} and college-wide` : 'college-wide'} subjects.</p>
        <SubjectsForm profileId={viewer.id} subjects={subjects} initial={initial} />
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-lg font-bold">Appearance</h2>
        <ThemePicker />
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-lg font-bold">Sessions</h2>
        <p className="text-sm text-muted">Lost a phone or used a shared computer? Sign out everywhere ends every session.</p>
        <div className="flex flex-wrap gap-2">
          <SignOutButton />
          <SignOutButton everywhere />
        </div>
      </Card>
    </div>
  );
}
