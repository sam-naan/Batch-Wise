// A short-lived cookie that carries the viewer's own profile, so most page loads skip the database round trip
// for it. The middleware fills it (see lib/supabase/middleware.ts) and verifies who is signed in; a cookie is
// only used when its id matches that verified user. It is display data: authority (roles, RLS) never depends
// on it, and pages that gate on a role read the profile fresh.
import type { Viewer } from '@/lib/viewer';

export const VIEWER_COOKIE = 'bw_vw';
/** Request header the middleware sets to the id of the user whose session it verified. */
export const UID_HEADER = 'x-bw-uid';
export const VIEWER_TTL_SECONDS = 300;

export function serializeViewer(viewer: Viewer, now: number = Date.now()): string {
  return encodeURIComponent(JSON.stringify({ exp: now + VIEWER_TTL_SECONDS * 1000, v: viewer }));
}

export function parseViewer(raw: string | undefined | null, uid: string | undefined | null, now: number = Date.now()): Viewer | null {
  if (!raw || !uid) return null;
  try {
    const data = JSON.parse(decodeURIComponent(raw)) as { exp?: unknown; v?: Viewer };
    if (typeof data.exp !== 'number' || data.exp < now) return null;
    const v = data.v;
    if (!v || typeof v !== 'object' || v.id !== uid || typeof v.display_name !== 'string' || !v.college) return null;
    return v;
  } catch {
    return null;
  }
}

/** Browser only: forget the cached profile, so the next page load reads it fresh (after edits and on sign-out). */
export function clearViewerCache() {
  document.cookie = `${VIEWER_COOKIE}=; Max-Age=0; Path=/`;
}
