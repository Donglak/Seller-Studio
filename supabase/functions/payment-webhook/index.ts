// POST /functions/v1/payment-webhook — called by the payment provider, not by users (verify_jwt = false).
// Signature verified per provider; processing is idempotent on payment_events(provider, event_id).
// 2xx ⇒ provider stops retrying; 5xx ⇒ provider retries (error stored on payment_events).
import { errorJson, json } from '../_shared/http.ts'
import { adminClient } from '../_shared/supabase.ts'
import { DEV_SIGNATURE_HEADER } from '../_shared/billing/dev.ts'
import { PADDLE_SIGNATURE_HEADER } from '../_shared/billing/paddle.ts'
import { adapterFor, processEvent } from '../_shared/billing/runtime.ts'
import { BillingError, type ProviderName } from '../_shared/billing/types.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const provider: ProviderName | null =
    req.headers.has(PADDLE_SIGNATURE_HEADER) ? 'paddle' : req.headers.has(DEV_SIGNATURE_HEADER) ? 'dev' : null
  if (!provider) return errorJson(401, 'invalid_signature', 'Missing signature.')

  const db = adminClient()
  let adapter
  try {
    adapter = adapterFor(provider, db)
  } catch (e) {
    console.error('payment-webhook config', e instanceof Error ? e.message : e)
    adapter = null
  }
  if (!adapter) return errorJson(503, 'not_configured', 'Webhook not configured.')

  const raw = await req.text()
  let event
  try {
    event = await adapter.parseWebhook(raw, req.headers)
  } catch (e) {
    if (e instanceof BillingError && e.code === 'invalid_signature') return errorJson(401, 'invalid_signature', 'Invalid signature.')
    // Signed but unusable (e.g. unknown price): 500 so the provider retries after we fix config.
    console.error('payment-webhook parse', e instanceof Error ? e.message : e)
    return errorJson(500, 'invalid_payload', 'Could not process event.')
  }

  try {
    const status = await processEvent(db, event)
    return json({ status })
  } catch (e) {
    console.error('payment-webhook process', event.event_id, e instanceof Error ? e.message : e)
    return errorJson(500, 'internal', 'Could not process event.')
  }
})
