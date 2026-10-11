// HTTP plumbing shared by the Batch Wise Edge Functions: CORS, JSON responses, errors, input checks.

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error') {
    super(message);
  }
}

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = allowedOrigins.length === 0 ? '*' : allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export type Body = Record<string, unknown>;

export function serve(handler: (req: Request, body: Body) => Promise<unknown>) {
  Deno.serve(async (req) => {
    const headers = { ...corsHeaders(req), 'Content-Type': 'application/json' };
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: corsHeaders(req) });
    }
    try {
      if (req.method !== 'POST') {
        throw new HttpError(405, 'Method not allowed.', 'method_not_allowed');
      }
      let body: Body;
      try {
        body = await req.json();
      } catch {
        throw new HttpError(400, 'Invalid request body.', 'bad_request');
      }
      const result = await handler(req, body ?? {});
      return new Response(JSON.stringify(result ?? {}), { headers });
    } catch (err) {
      if (err instanceof HttpError) {
        return new Response(JSON.stringify({ error: err.message, code: err.code }), {
          status: err.status,
          headers,
        });
      }
      console.error(err);
      return new Response(
        JSON.stringify({ error: 'Something went wrong. Please try again.', code: 'internal' }),
        { status: 500, headers },
      );
    }
  });
}

export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
}

export function text(body: Body, key: string, opts: { min?: number; max?: number } = {}): string {
  const value = body[key];
  const label = key.replace(/_/g, ' ');
  if (value === undefined || value === null || value === '') {
    throw new HttpError(400, `Missing ${label}.`, 'bad_request');
  }
  if (typeof value !== 'string') throw new HttpError(400, `Invalid ${label}.`, 'bad_request');
  const trimmed = value.trim();
  if (trimmed.length < (opts.min ?? 1) || trimmed.length > (opts.max ?? 200)) {
    throw new HttpError(400, `Invalid ${label}.`, 'bad_request');
  }
  return trimmed;
}

export function positiveInt(body: Body, key: string): number {
  const value = Number(body[key]);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new HttpError(400, `Invalid ${key.replace(/_/g, ' ')}.`, 'bad_request');
  }
  return value;
}
