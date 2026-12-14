import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/lib/database.types';
import { env } from '@/lib/env';
import type { Viewer } from '@/lib/viewer';
import { parseViewer, serializeViewer, UID_HEADER, VIEWER_COOKIE, VIEWER_TTL_SECONDS } from '@/lib/viewer-cache';

const PUBLIC_PATHS = ['/login', '/activate', '/reset', '/privacy', '/welcome'];

/** A pass-through response whose request carries the verified user id (and never a client-supplied one). */
function passThrough(request: NextRequest, uid: string | null) {
  const headers = new Headers(request.headers);
  headers.delete(UID_HEADER);
  if (uid) headers.set(UID_HEADER, uid);
  return NextResponse.next({ request: { headers } });
}

export async function updateSession(request: NextRequest) {
  let response = passThrough(request, null);
  const rebuild = (uid: string | null) => {
    const carried = response.cookies.getAll();
    response = passThrough(request, uid);
    carried.forEach((cookie) => response.cookies.set(cookie));
  };

  const supabase = createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = passThrough(request, null);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Verifies the JWT (and refreshes it when needed). Do not put code between client creation and this call.
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub ?? null;
  const signedIn = Boolean(uid);

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  // Signed-out visitors who open the app land on the welcome page; the address stays "/".
  if (!signedIn && path === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/welcome';
    const rewrite = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
    return rewrite;
  }
  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = path === '/' ? '' : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return redirectWithCookies(url, response);
  }
  if (signedIn && (path === '/login' || path === '/activate' || path === '/welcome')) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return redirectWithCookies(url, response);
  }

  if (uid) {
    // Keep the viewer cookie warm so pages don't each ask the database who is signed in.
    let viewerValue = request.cookies.get(VIEWER_COOKIE)?.value;
    let refreshed = false;
    if (!parseViewer(viewerValue, uid) && request.method === 'GET' && !isPublic) {
      const { data: profile } = await supabase.rpc('get_my_profile');
      if (profile) {
        viewerValue = serializeViewer(profile as unknown as Viewer);
        request.cookies.set(VIEWER_COOKIE, viewerValue);
        refreshed = true;
      }
    }
    rebuild(uid);
    if (refreshed && viewerValue) {
      response.cookies.set(VIEWER_COOKIE, viewerValue, {
        path: '/',
        maxAge: VIEWER_TTL_SECONDS,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
    }
  }
  return response;
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
