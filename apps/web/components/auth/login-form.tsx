'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { Turnstile } from './turnstile';
import { safeNext, useAuthCall } from './use-auth-call';

export function LoginForm({ next }: { next?: string }) {
  const { call, pending, error, goTo } = useAuthCall();
  const [rollNo, setRollNo] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = await call('login', { roll_no: rollNo, password, captcha_token: captcha });
    if (result) goTo(safeNext(next));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormError message={error} />
      <Field label="College ID" htmlFor="roll_no" hint="Your roll number or USN, e.g. 1RV23CS001">
        <Input
          id="roll_no"
          name="username"
          autoComplete="username"
          autoCapitalize="characters"
          spellCheck={false}
          required
          value={rollNo}
          onChange={(e) => setRollNo(e.target.value.toUpperCase())}
          className="font-mono uppercase"
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        aside={
          <Link href="/reset" className="text-sm text-indigo underline underline-offset-2">
            Forgot password?
          </Link>
        }
      >
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Turnstile onToken={setCaptcha} />
      <Button type="submit" className="w-full" loading={pending} disabled={!rollNo || !password}>
        Sign in
      </Button>
    </form>
  );
}
