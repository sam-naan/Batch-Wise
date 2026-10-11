// Branded transactional email for activation and reset codes. Table layout with inline styles, because email
// clients ignore most CSS; the logo is attached inline (cid:) so it shows without loading remote images.
import { LOGO_PNG_BASE64 } from './brand-logo.ts';

export const LOGO_CID = 'batchwise-logo';
export const logoAttachment = { filename: 'batch-wise.png', content: LOGO_PNG_BASE64, cid: LOGO_CID };

export type OtpEmail = { subject: string; text: string; html: string };

const C = {
  page: '#EEF0F7',
  navy: '#12152A',
  card: '#FFFFFF',
  line: '#DDE0EC',
  ink: '#1C2346',
  muted: '#5D6488',
  indigo: '#2B3A8C',
  indigoSoft: '#E7EAF8',
  indigoEdge: '#B4BEEB',
  accent: '#D9901A',
};
const SANS = "'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Courier New', monospace";

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

export function renderOtpEmail(opts: {
  code: string;
  purpose: 'activate' | 'reset';
  name: string;
  collegeName: string;
}): OtpEmail {
  const activate = opts.purpose === 'activate';
  const heading = activate ? 'Activate your account' : 'Reset your password';
  const action = activate ? 'activate your Batch Wise account' : 'reset your Batch Wise password';
  const subject = `${opts.code} is your Batch Wise ${activate ? 'activation' : 'password reset'} code`;
  const name = escapeHtml(opts.name);
  const college = escapeHtml(opts.collegeName);

  const text = `Hi ${opts.name},\n\nYour code to ${action} is ${opts.code}. It expires in 10 minutes.\n\n` +
    `If you did not ask for this, ignore this email; your account stays safe. Batch Wise never asks for this ` +
    `code by phone or message.\n\nBatch Wise · ${opts.collegeName}`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Your code is ${opts.code}. It expires in 10 minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
<tr><td align="center" style="padding:32px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
    <tr><td style="background:${C.navy};border-radius:18px 18px 0 0;padding:26px 32px 22px;">
      <img src="cid:${LOGO_CID}" width="210" height="48" alt="Batch Wise" style="display:block;border:0;outline:none;width:210px;height:48px;">
      <div style="margin-top:14px;font:600 13px/1.4 ${SANS};letter-spacing:0.04em;color:#A3A8C8;">${college}</div>
    </td></tr>
    <tr><td style="height:4px;line-height:4px;font-size:0;background:${C.accent};">&nbsp;</td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.line};border-top:0;border-radius:0 0 18px 18px;padding:32px 32px 28px;">
      <h1 style="margin:0 0 10px;font:800 24px/1.25 ${SANS};letter-spacing:-0.01em;color:${C.ink};">${heading}</h1>
      <p style="margin:0 0 24px;font:400 16px/1.55 ${SANS};color:${C.ink};">Hi ${name}, use this code to ${action}.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td align="center" style="background:${C.indigoSoft};border:1px solid ${C.indigoEdge};border-bottom:4px solid ${C.indigoEdge};border-radius:14px;padding:20px 12px 18px;">
          <div style="font:600 12px/1 ${SANS};letter-spacing:0.12em;text-transform:uppercase;color:${C.muted};">Your code</div>
          <div style="margin-top:10px;font:700 36px/1.1 ${MONO};letter-spacing:10px;padding-left:10px;color:${C.indigo};">${opts.code}</div>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font:400 14px/1.5 ${SANS};color:${C.muted};text-align:center;">Expires in <strong style="color:${C.ink};">10 minutes</strong>. Enter it on the Batch Wise screen you came from.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
        <tr><td style="border-top:1px solid ${C.line};padding-top:18px;font:400 13px/1.55 ${SANS};color:${C.muted};">
          Didn&#39;t ask for this? Ignore this email and your account stays safe. Batch Wise never asks for this code by phone or message, and never asks for your college portal password.
        </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:20px 12px 0;font:400 12px/1.6 ${SANS};color:${C.muted};">
      <strong style="color:${C.ink};">Batch Wise</strong> &middot; Ask the batches above you<br>${college}
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
