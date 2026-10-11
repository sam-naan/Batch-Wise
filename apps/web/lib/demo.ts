import { env } from '@/lib/env';

/** Shared demo accounts that exist only in the `demo` college (see README → Demo accounts). */
export const DEMO_PASSWORD = 'BatchWise@Demo2026';

export const DEMO_ACCOUNTS = [
  { rollNo: '1DM25CS001', name: 'Riya Sharma', label: 'Junior', detail: '1st year · asks questions' },
  { rollNo: '1DM23CS042', name: 'Arjun Nair', label: 'Senior', detail: '4th year · answers, earns points' },
  { rollNo: '1DM23CS100', name: 'Demo Admin', label: 'Admin', detail: 'Roster, roles, moderation' },
] as const;

/** Demo logins are offered only when this deployment serves the demo college. */
export const showDemoLogins = env.collegeSlug === 'demo';
