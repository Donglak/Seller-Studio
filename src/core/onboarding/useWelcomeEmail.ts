import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { track } from '@/core/analytics/analytics'

const sessionKey = (userId: string) => `welcome_checked:${userId}`

/**
 * First visit of a verified user: ask the server to send the welcome email (idempotent server-side via
 * email_log). A "sent" answer means this is the user's first verified visit ⇒ signup_completed.
 */
export function useWelcomeEmail() {
  const { user } = useAuth()
  useEffect(() => {
    if (!user?.email_confirmed_at || sessionStorage.getItem(sessionKey(user.id))) return
    sessionStorage.setItem(sessionKey(user.id), '1')
    void supabase.functions.invoke<{ status: string }>('send-welcome', { body: {} }).then(({ data }) => {
      if (data?.status === 'sent') void track('signup_completed', {}, user.id)
    })
  }, [user?.id, user?.email_confirmed_at])
}
