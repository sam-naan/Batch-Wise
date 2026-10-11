// Supabase clients for Edge Functions. The secret key never leaves the function runtime.
import { createClient } from 'npm:@supabase/supabase-js@2.117.3';
import { HttpError } from './http.ts';

const url = Deno.env.get('SUPABASE_URL')!;

// Prefer the new publishable/secret keys; fall back to the legacy JWT keys.
function key(jsonVar: string, legacyVar: string): string {
  const raw = Deno.env.get(jsonVar);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.default === 'string') return parsed.default;
    } catch {
      // fall through to the legacy key
    }
  }
  const legacy = Deno.env.get(legacyVar);
  if (!legacy) throw new Error(`Missing ${jsonVar} / ${legacyVar}`);
  return legacy;
}

export const secretKey = key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const publishableKey = key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

/** Bypasses RLS. Only call service-role RPCs (svc_*) and narrowly scoped admin operations with it. */
export const admin = createClient(url, secretKey, options);

/** A fresh, unauthenticated client (used to sign users in). */
export function publicClient() {
  return createClient(url, publishableKey, options);
}

/** A client that acts as the calling user, so RLS applies. */
export function userClient(jwt: string) {
  return createClient(url, publishableKey, {
    ...options,
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
}

export async function requireUser(req: Request) {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt || jwt.startsWith('sb_')) {
    throw new HttpError(401, 'Please sign in.', 'unauthorized');
  }
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) {
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'unauthorized');
  }
  return { user: data.user, jwt };
}

/** Fixed-window rate limit backed by Postgres. Returns false when the bucket is exhausted. */
export async function hit(bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await admin.rpc('svc_rate_limit', {
    p_bucket: bucket,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) throw error;
  return data === true;
}

export async function rateLimit(bucket: string, max: number, windowSeconds: number) {
  if (!(await hit(bucket, max, windowSeconds))) {
    throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.', 'rate_limited');
  }
}
