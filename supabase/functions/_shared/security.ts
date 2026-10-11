// OTP, CAPTCHA, password strength and email delivery for the auth flows.
import nodemailer from 'npm:nodemailer@6.10.1';
import zxcvbn from 'npm:zxcvbn@4.4.2';
import { HttpError } from './http.ts';
import { secretKey } from './supabase.ts';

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
  // OTP_PEPPER is optional; the project's secret key (never sent to clients) is the fallback pepper.
  const pepper = Deno.env.get('OTP_PEPPER') || secretKey;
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

type Mail = { to: string; subject: string; text: string; html: string };

/**
 * Gmail (or any SMTP server) with an app password: delivers to any address without owning a domain.
 * Port 465 (implicit TLS), because Supabase Edge Functions block outgoing ports 25 and 587.
 */
async function sendWithSmtp(mail: Mail, user: string, pass: string) {
  const transport = nodemailer.createTransport({
    host: Deno.env.get('SMTP_HOST') || 'smtp.gmail.com',
    port: Number(Deno.env.get('SMTP_PORT') || 465),
    secure: true,
    auth: { user, pass: pass.replace(/\s+/g, '') },
  });
  try {
    await transport.sendMail({ from: Deno.env.get('EMAIL_FROM') || `Batch Wise <${user}>`, ...mail });
  } catch (err) {
    console.error('SMTP error', err instanceof Error ? err.message : err);
    throw new HttpError(502, 'We could not send the email right now. Please try again shortly.', 'email_failed');
  } finally {
    transport.close();
  }
}

/** Resend: needs a domain verified in Resend to deliver to anyone but the Resend account owner. */
async function sendWithResend(mail: Mail, apiKey: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM') || 'Batch Wise <onboarding@resend.dev>',
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }),
  });
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    throw new HttpError(502, 'We could not send the email right now. Please try again shortly.', 'email_failed');
  }
}

export async function sendOtpEmail(opts: {
  to: string;
  code: string;
  purpose: 'activate' | 'reset';
  name: string;
  collegeName: string;
}) {
  const action = opts.purpose === 'activate' ? 'activate your Batch Wise account' : 'reset your Batch Wise password';
  const subject = opts.purpose === 'activate'
    ? `${opts.code} is your Batch Wise activation code`
    : `${opts.code} is your Batch Wise password reset code`;
  const text = `Hi ${opts.name},\n\nYour code to ${action} is ${opts.code}. It expires in 10 minutes.\n\n` +
    `If you did not ask for this, you can ignore this email.\n\nBatch Wise · ${opts.collegeName}`;
  const html = `<div style="font-family:system-ui,sans-serif;color:#1C2346;max-width:480px">` +
    `<p>Hi ${escapeHtml(opts.name)},</p><p>Your code to ${action} is:</p>` +
    `<p style="font:700 28px ui-monospace,monospace;letter-spacing:6px;color:#2B3A8C">${opts.code}</p>` +
    `<p>It expires in 10 minutes. If you did not ask for this, you can ignore this email.</p>` +
    `<p style="color:#5D6488">Batch Wise · ${escapeHtml(opts.collegeName)}</p></div>`;
  const mail = { to: opts.to, subject, text, html };

  // Gmail/SMTP first (works for any @gmail.com recipient with no domain), then Resend.
  const smtpUser = Deno.env.get('SMTP_USER');
  const smtpPass = Deno.env.get('SMTP_PASS');
  if (smtpUser && smtpPass) return await sendWithSmtp(mail, smtpUser, smtpPass);
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (resendKey) return await sendWithResend(mail, resendKey);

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

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
