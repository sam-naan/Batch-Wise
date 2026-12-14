import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ConnectionState } from '@/components/network/connect-button';
import { ProfileView, type ProfileStats } from '@/components/profile/profile-view';
import { currentSemester } from '@/lib/format';
import { getDepartments } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireViewer();
  const supabase = await createClient();
  const own = id === viewer.id;
  const [{ data: profile }, { data: stats }, { data: subjects }, { data: answers }, { data: connectionCount }, { data: connectionState }, departments] = await Promise.all([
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
    getDepartments(),
  ]);
  if (!profile) notFound();
  const department = departments.find((d) => d.id === profile.department_id) ?? null;
  
  const helps = (subjects ?? []).filter((x) => x.can_help && x.subject).map((x) => ({ id: x.subject!.id, name: x.subject!.name }));
  const semester = currentSemester(profile.join_year, { alumni: profile.role === 'alumni' });
  const connections = connectionCount ?? 0;

  return (
    <ProfileView
      profile={profile}
      department={department}
      semester={semester}
      connections={connections}
      connectionState={(connectionState ?? 'none') as ConnectionState}
      stats={(stats ?? {}) as Partial<ProfileStats>}
      helps={helps}
      answers={answers ?? []}
      own={own}
      collegeName={viewer.college.name}
    />
  );
}
