// POST /functions/v1/billing-portal → { url } — provider self-service page (payment method, cancel).
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient, userFromRequest } from '../_shared/supabase.ts'
import { adapterFor } from '../_shared/billing/runtime.ts'
import type { ProviderName } from '../_shared/billing/types.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const user = await userFromRequest(req)
  if (!user) return errorJson(401, 'unauthorized', 'Please sign in.')

  const db = adminClient()
  const { data: sub, error } = await db.from('subscriptions')
    .select('provider, provider_subscription_id, provider_customer_id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) return errorJson(500, 'internal', 'Could not load your subscription.')
  if (!sub?.provider_customer_id || !sub.provider_subscription_id) {
    return errorJson(404, 'no_subscription', 'You do not have a paid plan to manage.')
  }

  try {
    const adapter = adapterFor(sub.provider as ProviderName, db)
    const url = adapter ? await adapter.portalUrl(sub.provider_customer_id, sub.provider_subscription_id) : null
    if (!url) return errorJson(400, 'not_supported', 'Self-service billing is not available for this plan.')
    return json({ url })
  } catch (e) {
    console.error('billing-portal', e instanceof Error ? e.message : e)
    return errorJson(502, 'provider_error', 'Could not open the billing portal. Please try again.')
  }
})
