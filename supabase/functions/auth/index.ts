// Batch Wise auth: roster-verified activation, login with college ID, password reset.
// Batch Wise never sees the college ERP password; the student creates a Batch Wise password
// after proving they own the college email on the roster.
import { type Body, clientIp, HttpError, serve, text } from '../_shared/http.ts';
import { admin, hit, publicClient, rateLimit } from '../_shared/supabase.ts';
import {
  assertStrongPassword,
  generateOtp,
  hashOtp,
  maskEmail,
  sendOtpEmail,
  turnstileEnabled,
  verifyCaptcha,
} from '../_shared/security.ts';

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

const WRONG_LOGIN = 'College ID or password is wrong. Try again or reset your password.';
const WRONG_CODE = 'That code is wrong. Check the latest email and try again.';

function identity(body: Body) {
  const college = text(body, 'college', { max: 40 }).toLowerCase();
  const rollNo = text(body, 'roll_no', { min: 3, max: 32 }).toUpperCase().replace(/\s+/g, '');
  if (!/^[a-z0-9-]{2,40}$/.test(college) || !/^[A-Z0-9/-]{3,32}$/.test(rollNo)) {
    throw new HttpError(400, 'Check your college ID and try again.', 'bad_request');
  }
  return { college, rollNo };
}

function otpInput(body: Body) {
  const code = text(body, 'code', { min: 6, max: 6 });
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Enter the 6-digit code from your email.', 'bad_request');
  return code;
}

async function lookup(college: string, rollNo: string): Promise<RosterRow | null> {
  const { data, error } = await admin.rpc('svc_roster_lookup', { p_college_slug: college, p_roll_no: rollNo });
  if (error) throw error;
  return (data as RosterRow[])[0] ?? null;
}

async function signIn(email: string, password: string, revokeOthers = false) {
  const client = publicClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new HttpError(401, WRONG_LOGIN, 'invalid_credentials');
  if (revokeOthers) await client.auth.signOut({ scope: 'others' });
  const { access_token, refresh_token, expires_at } = data.session;
  return { session: { access_token, refresh_token, expires_at } };
}

async function verifyOtp(rosterId: number, purpose: 'activate' | 'reset', code: string) {
  const { data, error } = await admin.rpc('svc_otp_verify', {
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

async function issueOtp(row: RosterRow, purpose: 'activate' | 'reset', email: string) {
  const code = generateOtp();
  const { error } = await admin.rpc('svc_otp_store', {
    p_roster_id: row.roster_id,
    p_purpose: purpose,
    p_code_hash: await hashOtp(row.roster_id, purpose, code),
  });
  if (error) throw error;
  await sendOtpEmail({ to: email, code, purpose, name: row.full_name.split(' ')[0], collegeName: row.college_name });
  return { masked_email: maskEmail(email), expires_in: 600 };
}

async function activateStart(req: Request, body: Body) {
  const { college, rollNo } = identity(body);
  const ip = clientIp(req);
  await rateLimit(`otp:ip:${ip}`, 10, 900);
  await verifyCaptcha(body.captcha_token, ip);
  await rateLimit(`otp:roll:${college}:${rollNo}`, 3, 900);

  const row = await lookup(college, rollNo);
  if (!row || row.status === 'left') {
    throw new HttpError(
      404,
      "We couldn't find that college ID. Check it, or ask your department to add you to the roster.",
      'not_found',
    );
  }
  if (row.activated_at) {
    throw new HttpError(
      409,
      'This college ID is already activated. Sign in, or reset your password.',
      'already_active',
    );
  }
  if (!row.college_email) {
    throw new HttpError(
      422,
      'No college email is on record for this ID. Ask your department coordinator to update the roster.',
      'no_email',
    );
  }
  return issueOtp(row, 'activate', row.college_email);
}

async function activateComplete(req: Request, body: Body) {
  const { college, rollNo } = identity(body);
  const code = otpInput(body);
  const password = text(body, 'password', { min: 1, max: 200 });
  const ip = clientIp(req);
  await rateLimit(`verify:ip:${ip}`, 30, 900);
  await rateLimit(`verify:roll:${college}:${rollNo}`, 10, 900);

  const row = await lookup(college, rollNo);
  if (!row || row.activated_at || !row.college_email || row.status === 'left') {
    throw new HttpError(400, WRONG_CODE, 'invalid_code');
  }
  assertStrongPassword(password, [rollNo, row.full_name, row.college_email, 'batchwise', college]);
  await verifyOtp(row.roster_id, 'activate', code);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: row.college_email,
    password,
    email_confirm: true,
    app_metadata: { college_id: row.college_id, roster_id: row.roster_id },
  });
  if (error || !created.user) {
    if (error?.code === 'email_exists') {
      throw new HttpError(
        409,
        'An account already uses this college email. Sign in or reset your password.',
        'already_active',
      );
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

async function login(req: Request, body: Body) {
  const { college, rollNo } = identity(body);
  const password = text(body, 'password', { min: 1, max: 200 });
  const ip = clientIp(req);
  await rateLimit(`login:ip:${ip}`, 30, 900);
  // 5 attempts per college ID per 15 minutes; after that a CAPTCHA is required (when configured).
  if (!(await hit(`login:roll:${college}:${rollNo}`, 5, 900))) {
    if (!turnstileEnabled()) {
      throw new HttpError(429, 'Too many attempts. Wait 15 minutes or reset your password.', 'rate_limited');
    }
    await verifyCaptcha(body.captcha_token, ip);
  }

  const row = await lookup(college, rollNo);
  if (!row?.auth_email || row.status === 'left') {
    throw new HttpError(401, WRONG_LOGIN, 'invalid_credentials');
  }
  return signIn(row.auth_email, password);
}

async function resetStart(req: Request, body: Body) {
  const { college, rollNo } = identity(body);
  const ip = clientIp(req);
  await rateLimit(`otp:ip:${ip}`, 10, 900);
  await verifyCaptcha(body.captcha_token, ip);
  await rateLimit(`otp:roll:${college}:${rollNo}`, 3, 900);

  const row = await lookup(college, rollNo);
  if (!row?.auth_email || row.status === 'left') {
    throw new HttpError(404, "We couldn't find an activated account for that college ID.", 'not_found');
  }
  return issueOtp(row, 'reset', row.auth_email);
}

async function resetComplete(req: Request, body: Body) {
  const { college, rollNo } = identity(body);
  const code = otpInput(body);
  const password = text(body, 'password', { min: 1, max: 200 });
  const ip = clientIp(req);
  await rateLimit(`verify:ip:${ip}`, 30, 900);
  await rateLimit(`verify:roll:${college}:${rollNo}`, 10, 900);

  const row = await lookup(college, rollNo);
  if (!row?.user_id || !row.auth_email) throw new HttpError(400, WRONG_CODE, 'invalid_code');
  assertStrongPassword(password, [rollNo, row.full_name, row.auth_email, 'batchwise', college]);
  await verifyOtp(row.roster_id, 'reset', code);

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
    case 'activate-start':
      return activateStart(req, body);
    case 'activate-complete':
      return activateComplete(req, body);
    case 'login':
      return login(req, body);
    case 'reset-start':
      return resetStart(req, body);
    case 'reset-complete':
      return resetComplete(req, body);
    default:
      throw new HttpError(400, 'Unknown action.', 'bad_request');
  }
});
