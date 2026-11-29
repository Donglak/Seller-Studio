type SentryModule = typeof import('@sentry/react')

const DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined
let sentry: SentryModule | null = null
let pendingUser: string | null | undefined

/**
 * Sentry is optional and lazy-loaded: without VITE_SENTRY_DSN the SDK is never downloaded.
 * PII is not collected by default; only the user id is attached.
 */
export function initSentry(): void {
  if (!DSN || sentry) return
  void import('@sentry/react').then((mod) => {
    mod.init({
      dsn: DSN,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.1,
      integrations: [mod.browserTracingIntegration()],
    })
    sentry = mod
    if (pendingUser !== undefined) setSentryUser(pendingUser)
  })
}

export function setSentryUser(userId: string | null): void {
  if (!sentry) {
    pendingUser = userId
    return
  }
  sentry.setUser(userId ? { id: userId } : null)
}

export function captureException(error: unknown): void {
  if (sentry) sentry.captureException(error)
  else if (import.meta.env.DEV) console.error(error)
}
