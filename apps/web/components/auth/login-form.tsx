'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { createClient } from '@/lib/supabase/client';
import { safeNext } from './use-auth-call';

export function LoginForm({ next }: { next?: string }) {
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
      // One full navigation, not replace + refresh (which rendered the home page twice). The button stays busy
      // until the new page takes over.
      window.location.replace(safeNext(next));
      return;
    } catch {
      setError('Network error. Check your connection and try again.');
    }
    setPending(false);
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
        {pending ? 'Signing you in…' : 'Sign in'}
      </Button>
    </form>
  );
}
