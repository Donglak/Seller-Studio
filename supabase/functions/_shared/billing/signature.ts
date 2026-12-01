// HMAC-SHA256 signatures over `${ts}:${rawBody}` (Paddle's scheme; the dev provider reuses it).
// Web Crypto only, so it runs in Deno and in Node/Vitest.

const enc = new TextEncoder()

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sha256Hex(message: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(message))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Header format `ts=<unix>;h1=<hex>[;h1=<hex>]` (multiple h1 during secret rotation). */
export function parseSignatureHeader(header: string | null): { ts: number; signatures: string[] } | null {
  if (!header) return null
  let ts = NaN
  const signatures: string[] = []
  for (const part of header.split(';')) {
    const [k, v] = part.split('=', 2).map((s) => s.trim())
    if (k === 'ts' && v) ts = Number(v)
    else if (k === 'h1' && v) signatures.push(v.toLowerCase())
  }
  return Number.isFinite(ts) && signatures.length ? { ts, signatures } : null
}

/** Max accepted age of a signed request (replay window). */
export const SIGNATURE_TOLERANCE_SECONDS = 300

export async function verifySignature(
  secret: string, header: string | null, rawBody: string, now: Date = new Date(),
): Promise<boolean> {
  const parsed = parseSignatureHeader(header)
  if (!parsed) return false
  if (Math.abs(now.getTime() / 1000 - parsed.ts) > SIGNATURE_TOLERANCE_SECONDS) return false
  const expected = await hmacSha256Hex(secret, `${parsed.ts}:${rawBody}`)
  return parsed.signatures.some((s) => timingSafeEqual(s, expected))
}

export async function signatureHeader(secret: string, rawBody: string, now: Date = new Date()): Promise<string> {
  const ts = Math.floor(now.getTime() / 1000)
  return `ts=${ts};h1=${await hmacSha256Hex(secret, `${ts}:${rawBody}`)}`
}
