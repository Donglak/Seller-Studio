// POST /functions/v1/send-welcome (JWT) — sends the welcome email once per verified user.
// Called by the app on first sign-in; idempotent through email_log(user_id, template).
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient, userFromRequest } from '../_shared/supabase.ts'
import { emailProviderFromEnv } from '../_shared/email/provider.ts'
import { welcomeEmail } from '../_shared/email/templates.ts'

const TEMPLATE = 'welcome'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const user = await userFromRequest(req)
  if (!user) return errorJson(401, 'unauthorized', 'Please sign in.')
  if (!user.email || !user.email_confirmed_at) return errorJson(403, 'email_not_verified', 'Verify your email first.')

  const db = adminClient()
  const { data: claimed, error: claimErr } = await db.from('email_log')
    .upsert({ user_id: user.id, template: TEMPLATE }, { onConflict: 'user_id,template', ignoreDuplicates: true })
    .select('id')
  if (claimErr) return errorJson(500, 'internal', 'Could not send the email.')
  const logId = claimed?.[0]?.id as string | undefined
  if (!logId) return json({ status: 'already_sent' })

  try {
    const provider = emailProviderFromEnv((k) => Deno.env.get(k)?.trim() || undefined)
    const { data: profile } = await db.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
    const content = welcomeEmail(Deno.env.get('APP_URL') || 'http://127.0.0.1:5173', profile?.full_name)
    const messageId = await provider.send({ to: user.email, ...content })
    await db.from('email_log').update({ provider: provider.name, provider_message_id: messageId }).eq('id', logId)
    return json({ status: 'sent' })
  } catch (e) {
    // Release the slot so a later visit retries.
    await db.from('email_log').delete().eq('id', logId)
    console.error('send-welcome', e instanceof Error ? e.message : e)
    return errorJson(502, 'provider_error', 'Could not send the email right now.')
  }
})
