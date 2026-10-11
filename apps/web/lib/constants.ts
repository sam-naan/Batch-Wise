import type { Enums } from '@/lib/database.types';

export type AppRole = Enums<'app_role'>;
export type OppType = Enums<'opp_type'>;

export const MOD_ROLES: AppRole[] = ['moderator', 'dept_admin', 'college_admin', 'super_admin'];
export const ADMIN_ROLES: AppRole[] = ['dept_admin', 'college_admin', 'super_admin'];
export const isMod = (role: AppRole | undefined | null) => !!role && MOD_ROLES.includes(role);
export const isAdmin = (role: AppRole | undefined | null) => !!role && ADMIN_ROLES.includes(role);

export const ROLE_LABELS: Record<AppRole, string> = {
  student: 'Student',
  alumni: 'Alumni',
  moderator: 'Moderator',
  faculty: 'Faculty',
  dept_admin: 'Department admin',
  college_admin: 'College admin',
  super_admin: 'Batch Wise team',
};

export const OPP_TYPE_LABELS: Record<OppType, string> = {
  internship_referral: 'Internship referral',
  hackathon_team: 'Hackathon team',
  club_recruitment: 'Club recruitment',
  project_help: 'Project help',
  event_volunteers: 'Event volunteers',
  other: 'Other',
};

export const REPORT_REASONS = [
  { value: 'ragging_harassment', label: 'Ragging or harassment', urgent: true },
  { value: 'personal_info', label: 'Shares personal information' },
  { value: 'abusive', label: 'Abusive or personal attack' },
  { value: 'wrong_info', label: 'Wrong or misleading information' },
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'other', label: 'Something else' },
] as const;

export const REPORT_REASON_LABELS: Record<string, string> = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label]),
);

/** Verify the current number on antiragging.in before launch (plan §11). */
export const ANTI_RAGGING_HELPLINE = { phone: '1800-180-5522', email: 'helpline@antiragging.in', site: 'https://www.antiragging.in' };

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
