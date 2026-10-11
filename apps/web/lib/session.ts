import 'server-only';

import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { AppRole } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';

export type Viewer = {
  id: string;
  roll_no: string;
  display_name: string;
  join_year: number;
  role: AppRole;
  bio: string | null;
  avatar_path: string | null;
  show_roll_no: boolean;
  restricted_until: string | null;
  created_at: string;
  department: { id: number; code: string; name: string } | null;
  college: { id: number; name: string; slug: string };
};

/** The signed-in student's own profile (including their roll number), once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_profile');
  if (error) return null;
  return (data as Viewer | null) ?? null;
});

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  return viewer;
}
