// POST /functions/v1/create-checkout  { plan_code }
// → { provider: 'paddle', transaction_id }  (client opens Paddle.js checkout)
// → { provider: 'dev', status }             (local only: subscription activated immediately)
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient, userFromRequest } from '../_shared/supabase.ts'
import { checkoutAdapter, processEvent } from '../_shared/billing/runtime.ts'
import { BillingError, CheckoutInput } from '../_shared/billing/types.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const user = await userFromRequest(req)
  if (!user) return errorJson(401, 'unauthorized', 'Please sign in.')
  if (!user.email) return errorJson(400, 'invalid_input', 'Your account has no email address.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorJson(400, 'invalid_input', 'Request body must be JSON.')
  }
  const parsed = CheckoutInput.safeParse(body)
  if (!parsed.success) return errorJson(400, 'invalid_input', 'Choose a valid plan.', { field: 'plan_code' })
  const planCode = parsed.data.plan_code

  const db = adminClient()

  const { data: plan, error: planErr } = await db.from('plans').select('code').eq('code', planCode).eq('active', true).maybeSingle()
  if (planErr) return errorJson(500, 'internal', 'Could not load plans.')
  if (!plan) return errorJson(400, 'invalid_input', 'This plan is not available.', { field: 'plan_code' })

  const { count, error: subErr } = await db.from('subscriptions').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).in('status', ['trialing', 'active', 'past_due'])
  if (subErr) return errorJson(500, 'internal', 'Could not check your subscription.')
  if ((count ?? 0) > 0) {
    return errorJson(409, 'already_subscribed', 'You already have an active plan. Manage it from the Billing page.')
  }

  try {
    const adapter = checkoutAdapter(db)
    const result = await adapter.createCheckout({ userId: user.id, email: user.email, planCode })
    if (result.kind === 'overlay') {
      return json({ provider: adapter.name, transaction_id: result.transactionId })
    }
    const status = await processEvent(db, result.event)
    return json({ provider: adapter.name, status })
  } catch (e) {
    console.error('create-checkout', e instanceof Error ? e.message : e)
    if (e instanceof BillingError && e.code === 'not_configured') {
      return errorJson(503, 'not_configured', 'Checkout is temporarily unavailable.')
    }
    return errorJson(502, 'provider_error', 'Could not start checkout. Please try again.')
  }
})
