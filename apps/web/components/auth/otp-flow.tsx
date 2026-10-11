'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, FormError, Input } from '@/components/ui/field';
import { Turnstile } from './turnstile';
import { useAuthCall } from './use-auth-call';

type Mode = 'activate' | 'reset';

const copy = {
  activate: {
    start: 'activate-start',
    complete: 'activate-complete',
    sendLabel: 'Send code to my college email',
    submitLabel: 'Activate account',
    passwordLabel: 'Create a Batch Wise password',
    after: '/settings?welcome=1',
  },
  reset: {
    start: 'reset-start',
    complete: 'reset-complete',
    sendLabel: 'Send reset code',
    submitLabel: 'Set new password',
    passwordLabel: 'New password',
    after: '/',
  },
} as const;

/** Two-step OTP flow shared by activation and password reset. */
export function OtpFlow({ mode }: { mode: Mode }) {
  const text = copy[mode];
  const { call, pending, error, setError, goTo } = useAuthCall();
  const [step, setStep] = useState<'id' | 'code'>('id');
  const [rollNo, setRollNo] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    const result = await call<{ masked_email: string }>(text.start, { roll_no: rollNo, captcha_token: captcha });
    if (result) {
      setMaskedEmail(result.masked_email);
      setStep('code');
    }
  }

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    const result = await call(text.complete, { roll_no: rollNo, code, password });
    if (result) goTo(text.after);
  }

  if (step === 'id') {
    return (
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <FormError message={error} />
        <Field label="College ID" htmlFor="roll_no" hint="We'll email a 6-digit code to the college email on record.">
          <Input
            id="roll_no"
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            required
            value={rollNo}
            onChange={(e) => setRollNo(e.target.value.toUpperCase())}
            className="font-mono uppercase"
          />
        </Field>
        <Turnstile onToken={setCaptcha} />
        <Button type="submit" className="w-full" loading={pending} disabled={rollNo.trim().length < 3}>
          {text.sendLabel}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={complete} className="space-y-4" noValidate>
      <p className="rounded-[var(--radius-control)] bg-indigo-soft px-3 py-2.5 text-sm">
        We sent a code to <span className="font-mono font-medium">{maskedEmail}</span>. It expires in 10 minutes.
      </p>
      <FormError message={error} />
      <Field label="6-digit code" htmlFor="code">
        <Input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          className="font-mono text-lg tracking-[0.4em]"
        />
      </Field>
      <Field label={text.passwordLabel} htmlFor="new-password" hint="At least 10 characters. A short sentence works well.">
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Field label="Type it again" htmlFor="confirm-password">
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      {mode === 'activate' ? (
        <Checkbox
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          label="I agree to how Batch Wise uses my data"
          hint={
            <>
              Your name, batch and department come from the college roster. Read the{' '}
              <Link href="/privacy" target="_blank" className="underline">
                privacy notice
              </Link>
              .
            </>
          }
        />
      ) : null}
      <Button
        type="submit"
        className="w-full"
        loading={pending}
        disabled={code.length !== 6 || password.length < 10 || (mode === 'activate' && !consent)}
      >
        {text.submitLabel}
      </Button>
      <button type="button" className="w-full text-sm text-indigo underline underline-offset-2" onClick={() => sendCode()}>
        Send a new code
      </button>
    </form>
  );
}
