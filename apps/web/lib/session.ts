import 'server-only';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { parseViewer, UID_HEADER, VIEWER_COOKIE } from '@/lib/viewer-cache';
import type { Viewer } from '@/lib/viewer';

export type { Viewer };

/** Always reads the profile from the database. Use it where a decision depends on the role. */
export const getFreshViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_profile');
  if (error) return null;
  return (data as Viewer | null) ?? null;
});

/**
 * The signed-in student's own profile (including their roll number), once per request. Served from the short
 * viewer cookie when the middleware verified it belongs to the signed-in user, otherwise read from the database.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const cached = parseViewer(jar.get(VIEWER_COOKIE)?.value, h.get(UID_HEADER));
  return cached ?? (await getFreshViewer());
});

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  return viewer;
}

/** Like requireViewer, but never from the cookie: for pages that gate on the role. */
export async function requireFreshViewer(): Promise<Viewer> {
  const viewer = await getFreshViewer();
  if (!viewer) redirect('/login');
  return viewer;
}
