import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface AuthState {
  session: Session | null
  user: User | null
  loading: boolean
  lastEvent: AuthChangeEvent | null
}

const AuthContext = createContext<AuthState>({ session: null, user: null, loading: true, lastEvent: null })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, user: null, loading: true, lastEvent: null })

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      // A locally stored session may belong to a deleted/banned user: verify it with the server once.
      if (data.session) {
        const { error } = await supabase.auth.getUser()
        if (error && (error.status === 401 || error.status === 403 || error.status === 404)) {
          await supabase.auth.signOut({ scope: 'local' })
          if (active) setState({ session: null, user: null, loading: false, lastEvent: 'SIGNED_OUT' })
          return
        }
      }
      if (active) setState((s) => ({ ...s, session: data.session, user: data.session?.user ?? null, loading: false }))
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, user: session?.user ?? null, loading: false, lastEvent: event })
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
