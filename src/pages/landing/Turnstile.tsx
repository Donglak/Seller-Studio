import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

// Cloudflare Turnstile, loaded only on the landing page. The script is third-party by design (bot check).
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string
  reset(id: string): void
  remove(id: string): void
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

let scriptPromise: Promise<TurnstileApi> | null = null
function loadTurnstile(): Promise<TurnstileApi> {
  scriptPromise ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile)
    const s = document.createElement('script')
    s.src = SCRIPT_URL
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile unavailable')))
    s.onerror = () => { scriptPromise = null; reject(new Error('turnstile failed to load')) }
    document.head.appendChild(s)
  })
  return scriptPromise
}

export interface TurnstileHandle { reset(): void }

/** Invisible unless Cloudflare needs an interaction. Calls onToken(null) when a token expires or errors. */
export const Turnstile = forwardRef<TurnstileHandle, { onToken: (token: string | null) => void }>(function Turnstile({ onToken }, ref) {
  const el = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const cb = useRef(onToken)
  cb.current = onToken

  useImperativeHandle(ref, () => ({
    reset: () => {
      cb.current(null)
      if (widget.current) window.turnstile?.reset(widget.current)
    },
  }), [])

  useEffect(() => {
    const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
    if (!sitekey || !el.current) return
    let cancelled = false
    loadTurnstile().then((ts) => {
      if (cancelled || !el.current) return
      widget.current = ts.render(el.current, {
        sitekey,
        appearance: 'interaction-only',
        callback: (t: string) => cb.current(t),
        'expired-callback': () => cb.current(null),
        'error-callback': () => cb.current(null),
      })
    }).catch(() => cb.current(null))
    return () => {
      cancelled = true
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [])

  return <div ref={el} />
})
