import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  console.warn('Supabase env vars missing — copy .env.example to .env.local')
}

// Browser client: anon key only. Privileged work happens in Edge Functions.
// Types are generated from the local schema: `npm run db:types` after every migration.
export const supabase = createClient<Database>(url ?? 'http://127.0.0.1:54321', anonKey ?? 'missing-anon-key', {
  auth: {
    flowType: 'pkce',          // email links come back as ?code=… and are exchanged automatically
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
})

/** Absolute URL inside this app, used for auth email redirects. */
export function appUrl(path: string): string {
  return new URL(path, window.location.origin).toString()
}
