'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { env } from '@/lib/env';
import { FunctionError, invokeFunction, type SessionTokens } from '@/lib/functions';
import { createClient } from '@/lib/supabase/client';

/** Calls the `auth` Edge Function and, when it returns a session, stores it in the cookie session. */
export function useAuthCall() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const call = useCallback(
    async <T,>(action: string, body: Record<string, unknown>): Promise<T | null> => {
      setPending(true);
      setError(null);
      try {
        const result = await invokeFunction<T & { session?: SessionTokens }>('auth', {
          action,
          college: env.collegeSlug,
          ...body,
        });
        if (result.session) {
          const { error: sessionError } = await createClient().auth.setSession(result.session);
          if (sessionError) throw new FunctionError('Could not start your session. Please sign in.', 'session', 0);
        }
        return result;
      } catch (err) {
        setError(err instanceof FunctionError ? err.message : 'Something went wrong. Please try again.');
        return null;
      } finally {
        setPending(false);
      }
    },
    [],
  );

  const goTo = useCallback(
    (path: string) => {
      router.replace(path);
      router.refresh();
    },
    [router],
  );

  return { call, pending, error, setError, goTo };
}

/** Only allow same-site relative redirects after sign-in. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}
