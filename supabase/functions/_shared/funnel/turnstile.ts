// Cloudflare Turnstile server-side verification (siteverify).
// Local/dev uses Cloudflare's published test keys (always pass); real keys before launch.
export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export async function verifyTurnstile(
  secret: string, token: string, ip: string | null, fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const body = new URLSearchParams({ secret, response: token })
  if (ip && ip !== 'unknown') body.set('remoteip', ip)
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, { method: 'POST', body })
    if (!res.ok) return false
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch {
    return false
  }
}
