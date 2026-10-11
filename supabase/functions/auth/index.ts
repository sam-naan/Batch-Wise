// Batch Wise auth: USN-first activation and email password reset.
// Students sign in with their email + Batch Wise password directly through Supabase Auth.
// Activation: USN on roster -> email matches the roster -> 6-digit code by email -> set password.
// Batch Wise never sees the college ERP password.
import { type Body, clientIp, HttpError, serve, text } from '../_shared/http.ts';
import { admin, publicClient, rateLimit } from '../_shared/supabase.ts';
import { assertStrongPassword, generateOtp, hashOtp, sendOtpEmail, verifyCaptcha } from '../_shared/security.ts';

type RosterRow = {
  roster_id: number;
  college_id: number;
  college_name: string;
  college_email: string | null;
  full_name: string;
  status: 'active' | 'alumni' | 'left';
  activated_at: string | null;
  user_id: string | null;
  auth_email: string | null;
};

const WRONG_CODE = 'That code is wrong. Check the latest email and try again.';
const USN_FORMAT = /^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$/;
const EMAIL_FORMAT = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function college(body: Body) {
  const slug = text(body, 'college', { max: 40 }).toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) throw new HttpError(400, 'Unknown college.', 'bad_request');
  return slug;
}

function usnInput(body: Body) {
  const usn = text(body, 'usn', { min: 3, max: 32 }).toUpperCase().replace(/\s+/g, '');
  if (!USN_FORMAT.test(usn)) throw new HttpError(400, 'Enter your USN like 2JI24CS109.', 'bad_usn');
  return usn;
}

function emailInput(body: Body) {
  const email = text(body, 'email', { max: 254 }).toLowerCase();
  if (!EMAIL_FORMAT.test(email)) throw new HttpError(400, 'Enter a valid email address.', 'bad_email');
  return email;
}

function codeInput(body: Body) {
  const code = text(body, 'code', { min: 6, max: 6 });
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Enter the 6-digit code from your email.', 'bad_request');
  return code;
}

async function byUsn(slug: string, usn: string): Promise<RosterRow | null> {
  const { data, error } = await admin.rpc('svc_roster_lookup', { p_college_slug: slug, p_roll_no: usn });
  if (error) throw error;
  return (data as RosterRow[])[0] ?? null;
}

async function byEmail(slug: string, email: string): Promise<RosterRow | null> {
  const { data, error } = await admin.rpc('svc_roster_lookup_email', { p_college_slug: slug, p_email: email });
  if (error) throw error;
  return (data as RosterRow[])[0] ?? null;
}

/** USN must be on the roster, not yet activated, and have an email on record. */
function assertActivatable(row: RosterRow | null): asserts row is RosterRow & { college_email: string } {
  if (!row || row.status === 'left') {
    throw new HttpError(
      404,
      "We couldn't find that USN. Check it, or ask your department to add you to Batch Wise.",
      'not_found',
    );
  }
  if (row.activated_at) {
    throw new HttpError(
      409,
      'This USN is already activated. Sign in with your email, or reset your password.',
      'already_active',
    );
  }
  if (!row.college_email) {
    throw new HttpError(
      422,
      'No email is on record for this USN. Ask your department coordinator to add it.',
      'no_email',
    );
  }
}

async function checkCode(rosterId: number, purpose: 'activate' | 'reset', code: string, consume: boolean) {
  const { data, error } = await admin.rpc(consume ? 'svc_otp_verify' : 'svc_otp_check', {
    p_roster_id: rosterId,
    p_purpose: purpose,
    p_code_hash: await hashOtp(rosterId, purpose, code),
  });
  if (error) throw error;
  if (data === 'ok') return;
  if (data === 'expired') throw new HttpError(400, 'That code has expired. Request a new one.', 'code_expired');
  if (data === 'locked') throw new HttpError(429, 'Too many wrong codes. Request a new code.', 'code_locked');
  throw new HttpError(400, WRONG_CODE, 'invalid_code');
}

async function sendCode(row: RosterRow, purpose: 'activate' | 'reset', email: string) {
  const code = generateOtp();
  const { error } = await admin.rpc('svc_otp_store', {
    p_roster_id: row.roster_id,
    p_purpose: purpose,
    p_code_hash: await hashOtp(row.roster_id, purpose, code),
  });
  if (error) throw error;
  const name = row.full_name && row.full_name !== row.college_email ? row.full_name.split(' ')[0] : 'there';
  await sendOtpEmail({ to: email, code, purpose, name, collegeName: row.college_name });
}

async function signIn(email: string, password: string, revokeOthers = false) {
  const client = publicClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new HttpError(401, 'Email or password is wrong.', 'invalid_credentials');
  if (revokeOthers) await client.auth.signOut({ scope: 'others' });
  const { access_token, refresh_token, expires_at } = data.session;
  return { session: { access_token, refresh_token, expires_at } };
}

// Step 1: is this USN on the roster and not yet activated?
async function activateCheck(req: Request, body: Body) {
  const slug = college(body);
  const usn = usnInput(body);
  await rateLimit(`check:ip:${clientIp(req)}`, 30, 900);
  assertActivatable(await byUsn(slug, usn));
  return { ok: true };
}

// Step 2: the email must match the one the college gave us for this USN; then email a code.
async function activateSend(req: Request, body: Body) {
  const slug = college(body);
  const usn = usnInput(body);
  const email = emailInput(body);
  const ip = clientIp(req);
  await rateLimit(`otp:ip:${ip}`, 10, 900);
  await verifyCaptcha(body.captcha_token, ip);
  const row = await byUsn(slug, usn);
  assertActivatable(row);
  if (row.college_email.toLowerCase() !== email) {
    await rateLimit(`mismatch:${slug}:${usn}`, 5, 900);
    throw new HttpError(
      400,
      "This email doesn't match the one your college registered for this USN.",
      'email_mismatch',
    );
  }
  await rateLimit(`otp:usn:${slug}:${usn}`, 3, 900);
  await sendCode(row, 'activate', email);
  return { sent: true, expires_in: 600 };
}

// Step 3: confirm the code before asking for a password (does not use the code up).
async function activateVerify(req: Request, body: Body) {
  const slug = college(body);
  const usn = usnInput(body);
  const code = codeInput(body);
  await rateLimit(`verify:ip:${clientIp(req)}`, 30, 900);
  const row = await byUsn(slug, usn);
  assertActivatable(row);
  await checkCode(row.roster_id, 'activate', code, false);
  return { ok: true };
}

// Step 4: set the password, create the account and sign in.
async function activateComplete(req: Request, body: Body) {
  const slug = college(body);
  const usn = usnInput(body);
  const code = codeInput(body);
  const password = text(body, 'password', { min: 1, max: 200 });
  await rateLimit(`verify:ip:${clientIp(req)}`, 30, 900);
  const row = await byUsn(slug, usn);
  assertActivatable(row);
  assertStrongPassword(password, [usn, row.full_name, row.college_email, 'batchwise', 'jain']);
  await checkCode(row.roster_id, 'activate', code, true);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: row.college_email,
    password,
    email_confirm: true,
    app_metadata: { college_id: row.college_id, roster_id: row.roster_id },
  });
  if (error || !created.user) {
    if (error?.code === 'email_exists') {
      throw new HttpError(409, 'An account already uses this email. Sign in or reset your password.', 'already_active');
    }
    if (error?.code === 'weak_password') {
      throw new HttpError(400, 'That password is too weak. Try a longer one.', 'weak_password');
    }
    throw error ?? new Error('createUser returned no user');
  }
  const { error: profileError } = await admin.rpc('svc_create_profile', {
    p_user_id: created.user.id,
    p_roster_id: row.roster_id,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    throw profileError;
  }
  return signIn(row.college_email, password);
}

// Reset step 1: always answers the same way, so it can't be used to find registered emails.
async function resetSend(req: Request, body: Body) {
  const slug = college(body);
  const email = emailInput(body);
  const ip = clientIp(req);
  await rateLimit(`otp:ip:${ip}`, 10, 900);
  await verifyCaptcha(body.captcha_token, ip);
  await rateLimit(`otp:email:${slug}:${email}`, 3, 900);
  const row = await byEmail(slug, email);
  if (row?.user_id && row.auth_email && row.status !== 'left') {
    await sendCode(row, 'reset', row.auth_email);
  }
  return { sent: true, expires_in: 600 };
}

async function resetRow(slug: string, email: string) {
  const row = await byEmail(slug, email);
  if (!row?.user_id || !row.auth_email) throw new HttpError(400, WRONG_CODE, 'invalid_code');
  return row as RosterRow & { user_id: string; auth_email: string };
}

async function resetVerify(req: Request, body: Body) {
  const slug = college(body);
  const email = emailInput(body);
  const code = codeInput(body);
  await rateLimit(`verify:ip:${clientIp(req)}`, 30, 900);
  const row = await resetRow(slug, email);
  await checkCode(row.roster_id, 'reset', code, false);
  return { ok: true };
}

async function resetComplete(req: Request, body: Body) {
  const slug = college(body);
  const email = emailInput(body);
  const code = codeInput(body);
  const password = text(body, 'password', { min: 1, max: 200 });
  await rateLimit(`verify:ip:${clientIp(req)}`, 30, 900);
  const row = await resetRow(slug, email);
  assertStrongPassword(password, [row.full_name, row.auth_email, 'batchwise', 'jain']);
  await checkCode(row.roster_id, 'reset', code, true);

  const { error } = await admin.auth.admin.updateUserById(row.user_id, { password });
  if (error) throw error;
  await admin.rpc('svc_audit', {
    p_college_id: row.college_id,
    p_actor: row.user_id,
    p_action: 'password_reset',
    p_target: `profile:${row.user_id}`,
    p_meta: {},
  });
  // Sign in with the new password and end every other session.
  return signIn(row.auth_email, password, true);
}

serve((req, body) => {
  switch (body.action) {
    case 'activate-check':
      return activateCheck(req, body);
    case 'activate-send':
      return activateSend(req, body);
    case 'activate-verify':
      return activateVerify(req, body);
    case 'activate-complete':
      return activateComplete(req, body);
    case 'reset-send':
      return resetSend(req, body);
    case 'reset-verify':
      return resetVerify(req, body);
    case 'reset-complete':
      return resetComplete(req, body);
    default:
      throw new HttpError(400, 'Unknown action.', 'bad_request');
  }
});
