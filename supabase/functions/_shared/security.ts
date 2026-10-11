// OTP, CAPTCHA, password strength and email delivery for the auth flows.
import zxcvbn from 'npm:zxcvbn@4.4.2';
import { HttpError } from './http.ts';

const encoder = new TextEncoder();

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Uniform 6-digit code (rejection sampling avoids modulo bias). */
export function generateOtp(): string {
  const limit = Math.floor(0xffffffff / 1_000_000) * 1_000_000;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return String(buf[0] % 1_000_000).padStart(6, '0');
}

export function hashOtp(rosterId: number, purpose: 'activate' | 'reset', code: string): Promise<string> {
  const pepper = Deno.env.get('OTP_PEPPER');
  if (!pepper || pepper.length < 32) {
    throw new HttpError(503, 'Sign-up is not configured yet. Please contact your college admin.', 'otp_unconfigured');
  }
  return sha256Hex(`${pepper}:${purpose}:${rosterId}:${code}`);
}

/** a***@college.edu.in: confirms which inbox without revealing the address. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 1)}***@${domain}`;
}

export function turnstileEnabled(): boolean {
  return Boolean(Deno.env.get('TURNSTILE_SECRET'));
}

export async function verifyCaptcha(token: unknown, ip: string) {
  const secret = Deno.env.get('TURNSTILE_SECRET');
  if (!secret) return;
  if (typeof token !== 'string' || !token) {
    throw new HttpError(400, 'Please complete the security check.', 'captcha_required');
  }
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const result = await res.json().catch(() => ({ success: false }));
  if (!result.success) {
    throw new HttpError(400, 'The security check failed. Please try again.', 'captcha_failed');
  }
}

export function assertStrongPassword(password: string, userInputs: string[]) {
  if (password.length < 10) {
    throw new HttpError(400, 'Use at least 10 characters for your password.', 'weak_password');
  }
  if (password.length > 72) {
    throw new HttpError(400, 'Use at most 72 characters for your password.', 'weak_password');
  }
  const result = zxcvbn(password, userInputs.filter(Boolean));
  if (result.score < 3) {
    const hint = result.feedback?.warning || result.feedback?.suggestions?.[0] || 'Add more words or characters.';
    throw new HttpError(400, `That password is too easy to guess. ${hint}`.trim(), 'weak_password');
  }
}

export async function sendOtpEmail(opts: {
  to: string;
  code: string;
  purpose: 'activate' | 'reset';
  name: string;
  collegeName: string;
}) {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) {
    // Development only: print the code to the function logs instead of emailing it.
    if (Deno.env.get('DEV_OTP_LOG') === 'true') {
      console.log(`[DEV_OTP_LOG] ${opts.purpose} code for ${maskEmail(opts.to)}: ${opts.code}`);
      return;
    }
    throw new HttpError(
      503,
      'Email delivery is not configured yet. Please contact your college admin.',
      'email_unconfigured',
    );
  }
  const action = opts.purpose === 'activate' ? 'activate your Batch Wise account' : 'reset your Batch Wise password';
  const subject = opts.purpose === 'activate'
    ? 'Your Batch Wise activation code'
    : 'Your Batch Wise password reset code';
  const textBody = `Hi ${opts.name},\n\nYour code to ${action} is ${opts.code}. It expires in 10 minutes.\n\n` +
    `If you did not ask for this, you can ignore this email.\n\nBatch Wise · ${opts.collegeName}`;
  const html = `<div style="font-family:system-ui,sans-serif;color:#1C2346;max-width:480px">` +
    `<p>Hi ${escapeHtml(opts.name)},</p><p>Your code to ${action} is:</p>` +
    `<p style="font:700 28px ui-monospace,monospace;letter-spacing:6px;color:#2B3A8C">${opts.code}</p>` +
    `<p>It expires in 10 minutes. If you did not ask for this, you can ignore this email.</p>` +
    `<p style="color:#5D6488">Batch Wise · ${escapeHtml(opts.collegeName)}</p></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM') ?? 'Batch Wise <no-reply@batchwise.app>',
      to: [opts.to],
      subject,
      text: textBody,
      html,
    }),
  });
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    throw new HttpError(502, 'We could not send the email right now. Please try again shortly.', 'email_failed');
  }
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
