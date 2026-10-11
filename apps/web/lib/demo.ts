/**
 * Shared demo accounts. They live in the separate `demo` college, so they never see real student data.
 * Listed on the login page unless NEXT_PUBLIC_SHOW_DEMO_LOGINS=false.
 */
export const DEMO_PASSWORD = 'BatchWise@Demo2026';

export const DEMO_ACCOUNTS = [
  { email: 'riya.junior@example.com', usn: '2JI25CS001', name: 'Riya Sharma', label: 'Junior', detail: '1st year · asks questions' },
  { email: 'arjun.senior@example.com', usn: '2JI23CS042', name: 'Arjun Nair', label: 'Senior', detail: '4th year · answers, earns points' },
  { email: 'admin@example.com', usn: '2JI23CS100', name: 'Demo Admin', label: 'Admin', detail: 'Roster, roles, moderation' },
] as const;

export const showDemoLogins = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== 'false';
