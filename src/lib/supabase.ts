import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  console.warn('Supabase env vars missing — copy .env.example to .env.local')
}

// Browser client: anon key only. Privileged work happens in Edge Functions.
export const supabase = createClient(url ?? 'http://127.0.0.1:54321', anonKey ?? 'missing-anon-key')
