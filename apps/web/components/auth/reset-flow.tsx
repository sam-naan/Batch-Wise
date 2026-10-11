'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { CodeField, PasswordFields } from './password-fields';
import { Steps } from './steps';
import { Turnstile } from './turnstile';
import { useAuthCall } from './use-auth-call';

const LABELS = ['Email', 'Code', 'New password'];

export function ResetFlow() {
  const { call, pending, error, setError, goTo } = useAuthCall();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    if (await call('reset-send', { email, captcha_token: captcha })) {
      setCode('');
      setStep(1);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (await call('reset-verify', { email, code })) setStep(2);
  }

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) return setError('The passwords do not match.');
    if (await call('reset-complete', { email, code, password })) goTo('/');
  }

  return (
    <div>
      <Steps labels={LABELS} current={step} />
      <FormError message={error} />
      {step === 0 ? (
        <form onSubmit={sendCode} className="mt-4 space-y-4" noValidate>
          <Field label="Your email" htmlFor="email" hint="If an account uses this email, we'll send it a code.">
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
        </form>
      ) : null}
      {step === 1 ? (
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
      {step === 2 ? (
        <form onSubmit={complete} className="mt-4 space-y-4" noValidate>
          <PasswordFields
            label="New password"
            password={password}
            confirm={confirm}
            onPassword={setPassword}
            onConfirm={setConfirm}
          />
          <Button type="submit" className="w-full" loading={pending} disabled={password.length < 10 || password !== confirm}>
            Set new password
          </Button>
        </form>
      ) : null}
    </div>
  );
}
