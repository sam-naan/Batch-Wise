// Calls the Batch Wise Edge Functions. New publishable keys go on the `apikey` header only;
// the user's access token goes on Authorization when there is a session.
import { env } from '@/lib/env';

export class FunctionError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function invokeFunction<T>(
  name: 'auth' | 'ai',
  body: Record<string, unknown>,
  accessToken?: string,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.supabaseUrl}/functions/v1/${name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: env.supabaseKey,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new FunctionError('Network error. Check your connection and try again.', 'network', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new FunctionError(data.error ?? 'Something went wrong. Please try again.', data.code ?? 'error', res.status);
  }
  return data as T;
}

export type SessionTokens = { access_token: string; refresh_token: string; expires_at?: number };
