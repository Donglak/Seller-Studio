import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

const url = () => Deno.env.get('SUPABASE_URL')!
const anonKey = () => Deno.env.get('SUPABASE_ANON_KEY')!
const serviceKey = () => Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

/** Service-role client: bypasses RLS. Only use after authenticating and authorizing the caller. */
export function adminClient(): SupabaseClient {
  return createClient(url(), serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } })
}

/** Resolve the calling user from the Authorization header (verified by Supabase Auth). */
export async function userFromRequest(req: Request): Promise<User | null> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  const client = createClient(url(), anonKey(), {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) return null
  return data.user
}
