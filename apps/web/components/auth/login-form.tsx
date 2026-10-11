'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, showDemoLogins } from '@/lib/demo';
import { Turnstile } from './turnstile';
import { safeNext, useAuthCall } from './use-auth-call';

export function LoginForm({ next }: { next?: string }) {
  const { call, pending, error, goTo } = useAuthCall();
  const [rollNo, setRollNo] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);

  async function signIn(id: string, secret: string) {
    const result = await call('login', { roll_no: id, password: secret, captcha_token: captcha });
    if (result) goTo(safeNext(next));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await signIn(rollNo, password);
  }

  async function signInAsDemo(id: string) {
    setRollNo(id);
    setPassword(DEMO_PASSWORD);
    await signIn(id, DEMO_PASSWORD);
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
      {showDemoLogins ? (
        <section aria-labelledby="demo-heading" className="space-y-2 border-t border-line pt-4">
          <h2 id="demo-heading" className="font-sans text-sm font-bold">
            Try a demo account
          </h2>
          <p className="text-xs text-muted">
            Password for all: <span className="font-mono text-ink">{DEMO_PASSWORD}</span>
          </p>
          <ul className="grid gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.rollNo}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => signInAsDemo(account.rollNo)}
                  className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2 text-left transition hover:border-indigo disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">
                      {account.label} · {account.name}
                    </span>
                    <span className="block text-xs text-muted">{account.detail}</span>
                  </span>
                  <span className="font-mono text-xs whitespace-nowrap text-indigo">{account.rollNo}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </form>
  );
}
