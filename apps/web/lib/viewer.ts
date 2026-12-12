import type { AppRole } from '@/lib/constants';

/** The signed-in student's own profile, as returned by the get_my_profile RPC. */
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
