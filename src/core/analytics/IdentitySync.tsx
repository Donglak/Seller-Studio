import { useEffect } from 'react'
import { useAuth } from '@/core/auth/AuthProvider'
import { identifyUser } from '@/core/analytics/analytics'
import { setSentryUser } from '@/core/observability/sentry'

/** Keeps PostHog and Sentry identity in sync with the Supabase session. */
export function IdentitySync() {
  const { user, loading } = useAuth()
  const userId = user?.id ?? null
  useEffect(() => {
    if (loading) return
    identifyUser(userId)
    setSentryUser(userId)
  }, [userId, loading])
  return null
}
