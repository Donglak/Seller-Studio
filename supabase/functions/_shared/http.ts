// HTTP helpers for Edge Functions.

const JSON_HEADERS = { 'Content-Type': 'application/json' }

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

/** Error envelope: { error: { code, message } }. `message` must be safe to show to end users. */
export function errorJson(status: number, code: string, message: string, extra: Record<string, unknown> = {}): Response {
  return json({ error: { code, message, ...extra } }, status)
}

/**
 * Browser origins allowed to call user-facing functions: ALLOWED_ORIGINS (comma-separated) or APP_URL.
 * Exported for tests.
 */
export function allowedOrigins(get: (k: string) => string | undefined): string[] {
  const raw = get('ALLOWED_ORIGINS') || get('APP_URL') || 'http://127.0.0.1:5173'
  return raw.split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean)
}

export function corsHeadersFor(origin: string | null, allowed: string[]): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
  if (origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin
  return headers
}

// Runtime-agnostic env read (this module is also imported by Vitest/the app type-check).
const envGet = (k: string): string | undefined =>
  (globalThis as { Deno?: { env: { get(key: string): string | undefined } } }).Deno?.env.get(k)?.trim() || undefined

/** Wraps a handler with CORS for the app's origins only (preflight + response headers). */
export function withCors(handler: (req: Request) => Promise<Response>): (req: Request) => Promise<Response> {
  return async (req) => {
    const cors = corsHeadersFor(req.headers.get('Origin'), allowedOrigins(envGet))
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    const res = await handler(req)
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v)
    return res
  }
}
