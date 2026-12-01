// Edge-runtime wiring for billing: adapter selection from secrets + idempotent event processing.
import type { SupabaseClient } from '@supabase/supabase-js'
import { DevAdapter } from './dev.ts'
import { PaddleAdapter, parsePriceIds, type PaddleEnvironment } from './paddle.ts'
import { sha256Hex } from './signature.ts'
import { BillingError, type PaymentAdapter, type ProviderEvent, type ProviderName } from './types.ts'

const env = (k: string) => Deno.env.get(k)?.trim() || undefined

/** The dev provider must never run against a deployed (https) project. */
function devAllowed(): boolean {
  return env('PAYMENT_PROVIDER') === 'dev' && !!env('DEV_WEBHOOK_SECRET') && !(env('SUPABASE_URL') ?? '').startsWith('https://')
}

export function paddleAdapter(db: SupabaseClient): PaddleAdapter | null {
  const apiKey = env('PADDLE_API_KEY')
  const webhookSecret = env('PADDLE_WEBHOOK_SECRET')
  if (!apiKey || !webhookSecret) return null
  return new PaddleAdapter({
    apiKey,
    webhookSecret,
    environment: (env('PADDLE_ENVIRONMENT') === 'production' ? 'production' : 'sandbox') as PaddleEnvironment,
    priceIds: parsePriceIds(env('PADDLE_PRICE_IDS')),
    rememberCustomer: async (userId, customerId) => {
      const { error } = await db.from('billing_customers')
        .upsert({ provider: 'paddle', provider_customer_id: customerId, user_id: userId }, { onConflict: 'provider,provider_customer_id' })
      if (error) throw new BillingError('provider_error', `billing_customers: ${error.message}`)
    },
  })
}

/** Adapter used for new checkouts (PAYMENT_PROVIDER). */
export function checkoutAdapter(db: SupabaseClient): PaymentAdapter {
  const which = env('PAYMENT_PROVIDER') ?? 'paddle'
  // Any other value (e.g. "off") disables new checkouts; webhooks keep working (incident kill switch).
  if (which !== 'paddle' && which !== 'dev') throw new BillingError('not_configured', 'Checkout is disabled.')
  if (which === 'dev') {
    if (!devAllowed()) throw new BillingError('not_configured', 'Dev billing is disabled here.')
    return new DevAdapter(env('DEV_WEBHOOK_SECRET')!)
  }
  const paddle = paddleAdapter(db)
  if (!paddle) throw new BillingError('not_configured', 'Paddle is not configured.')
  return paddle
}

/** Adapter for an existing subscription's provider (portal, webhooks). */
export function adapterFor(provider: ProviderName, db: SupabaseClient): PaymentAdapter | null {
  if (provider === 'dev') return devAllowed() ? new DevAdapter(env('DEV_WEBHOOK_SECRET')!) : null
  return paddleAdapter(db)
}

export type ProcessStatus = 'applied' | 'duplicate' | 'ignored' | 'stale'

/**
 * BILLING.md webhook flow: store payment_events(provider, event_id) first (duplicate ⇒ stop),
 * then apply atomically in SQL. On failure the error is stored and rethrown (provider retries).
 */
export async function processEvent(db: SupabaseClient, ev: ProviderEvent): Promise<ProcessStatus> {
  const insert = await db.from('payment_events')
    .insert({
      provider: ev.provider, event_id: ev.event_id, event_type: ev.event_type,
      payload_hash: await sha256Hex(ev.raw), payload: ev.payload,
    })
    .select('id, processed_at')
    .single()

  let row = insert.data as { id: string; processed_at: string | null } | null
  if (insert.error) {
    if (insert.error.code !== '23505') throw new Error(`payment_events insert: ${insert.error.message}`)
    const existing = await db.from('payment_events').select('id, processed_at')
      .eq('provider', ev.provider).eq('event_id', ev.event_id).single()
    if (existing.error) throw new Error(`payment_events lookup: ${existing.error.message}`)
    row = existing.data as { id: string; processed_at: string | null }
    if (row.processed_at) return 'duplicate'
    // Seen before but failed: retry processing below.
  }

  const { data, error } = await db.rpc('billing_apply_event', { p_event: row!.id, p_sub: ev.subscription })
  if (error) {
    await db.from('payment_events').update({ error: error.message.slice(0, 500) }).eq('id', row!.id)
    throw new Error(`billing_apply_event: ${error.message}`)
  }
  return data as ProcessStatus
}
