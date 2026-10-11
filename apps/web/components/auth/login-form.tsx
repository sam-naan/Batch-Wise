'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, showDemoLogins } from '@/lib/demo';
import { createClient } from '@/lib/supabase/client';
import { safeNext } from './use-auth-call';

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(address: string, secret: string) {
    setPending(true);
    setError(null);
    try {
      const { error: authError } = await createClient().auth.signInWithPassword({
        email: address.trim().toLowerCase(),
        password: secret,
      });
      if (authError) {
        setError(
          authError.status === 429
            ? 'Too many attempts. Wait a few minutes and try again.'
            : 'Email or password is wrong. Try again or reset your password.',
        );
        return;
      }
      router.replace(safeNext(next));
      router.refresh();
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  }

  async function signInAsDemo(address: string) {
    setEmail(address);
    setPassword(DEMO_PASSWORD);
    await signIn(address, DEMO_PASSWORD);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        signIn(email, password);
      }}
      className="space-y-4"
      noValidate
    >
      <FormError message={error} />
      <Field label="Email" htmlFor="email" hint="The email your college registered for you, e.g. yourname@gmail.com">
        <Input
          id="email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
      <Button type="submit" className="w-full" loading={pending} disabled={!email || !password}>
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
              <li key={account.email}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => signInAsDemo(account.email)}
                  className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2 text-left transition hover:border-indigo disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">
                      {account.label} · {account.name}
                    </span>
                    <span className="block truncate font-mono text-xs text-muted">{account.email}</span>
                  </span>
                  <span className="font-mono text-xs whitespace-nowrap text-indigo">{account.usn}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </form>
  );
}
