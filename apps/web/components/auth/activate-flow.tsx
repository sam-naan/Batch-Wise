'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, FormError, Input } from '@/components/ui/field';
import { parseUsn, USN_EXAMPLE } from '@/lib/college';
import { CodeField, PasswordFields } from './password-fields';
import { Steps } from './steps';
import { Turnstile } from './turnstile';
import { useAuthCall } from './use-auth-call';

const LABELS = ['USN', 'Email', 'Code', 'Password'];

/** USN on roster -> matching email -> emailed code -> create password. */
export function ActivateFlow() {
  const { call, pending, error, setError, goTo } = useAuthCall();
  const [step, setStep] = useState(0);
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const parsed = parseUsn(usn);

  async function checkUsn(event: React.FormEvent) {
    event.preventDefault();
    if (!parsed) return setError(`Enter your USN like ${USN_EXAMPLE}.`);
    if (await call('activate-check', { usn })) setStep(1);
  }

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    if (await call('activate-send', { usn, email, captcha_token: captcha })) {
      setCode('');
      setStep(2);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (await call('activate-verify', { usn, code })) setStep(3);
  }

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) return setError('The passwords do not match.');
    if (await call('activate-complete', { usn, code, password })) goTo('/settings?welcome=1');
  }

  return (
    <div>
      <Steps labels={LABELS} current={step} />
      <FormError message={error} />

      {step === 0 ? (
        <form onSubmit={checkUsn} className="mt-4 space-y-4" noValidate>
          <Field
            label="USN"
            htmlFor="usn"
            hint={parsed ? `Batch of ${parsed.year} · ${parsed.branch} branch · roll ${parsed.roll}` : `For example ${USN_EXAMPLE}`}
          >
            <Input
              id="usn"
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={10}
              required
              autoFocus
              value={usn}
              onChange={(e) => setUsn(e.target.value.toUpperCase().replace(/\s/g, ''))}
              className="font-mono text-lg tracking-wider uppercase"
              placeholder={USN_EXAMPLE}
            />
          </Field>
          <Button type="submit" className="w-full" loading={pending} disabled={!parsed}>
            Continue
          </Button>
        </form>
      ) : null}

      {step === 1 ? (
        <form onSubmit={sendCode} className="mt-4 space-y-4" noValidate>
          <p className="rounded-[var(--radius-control)] bg-good-soft px-3 py-2.5 text-sm text-good">
            Found <span className="font-mono font-medium">{usn}</span> on the college list.
          </p>
          <Field label="Your email" htmlFor="email" hint="Enter the email you gave the college. We'll send a code to it.">
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              placeholder="yourname@gmail.com"
            />
          </Field>
          <Turnstile onToken={setCaptcha} />
          <Button type="submit" className="w-full" loading={pending} disabled={!email.includes('@')}>
            Send code
          </Button>
          <BackButton onClick={() => setStep(0)} />
        </form>
      ) : null}

      {step === 2 ? (
        <form onSubmit={verifyCode} className="mt-4 space-y-4" noValidate>
          <CodeField code={code} onCode={setCode} email={email} />
          <Button type="submit" className="w-full" loading={pending} disabled={code.length !== 6}>
            Verify code
          </Button>
          <button type="button" className="w-full text-sm text-indigo underline underline-offset-2" onClick={() => sendCode()}>
            Send a new code
          </button>
        </form>
      ) : null}

      {step === 3 ? (
        <form onSubmit={complete} className="mt-4 space-y-4" noValidate>
          <p className="rounded-[var(--radius-control)] bg-good-soft px-3 py-2.5 text-sm text-good">
            Code verified. Now create your Batch Wise password. You&apos;ll sign in with <span className="font-mono">{email}</span>.
          </p>
          <PasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
          <Checkbox
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            label="I agree to how Batch Wise uses my data"
            hint={
              <>
                Your USN, batch and branch come from the college list. Read the{' '}
                <Link href="/privacy" target="_blank" className="underline">
                  privacy notice
                </Link>
                .
              </>
            }
          />
          <Button
            type="submit"
            className="w-full"
            loading={pending}
            disabled={password.length < 10 || password !== confirm || !consent}
          >
            Create account
          </Button>
        </form>
      ) : null}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="w-full text-sm text-muted underline underline-offset-2" onClick={onClick}>
      Back
    </button>
  );
}
