// Paddle Billing (v2) adapter. The only place that knows Paddle's API and payload shapes.
// Docs: developer.paddle.com — webhooks/signature-verification, api-reference/{customers,transactions,customer-portals}.
import { z } from 'zod'
import { verifySignature } from './signature.ts'
import {
  BillingError, SELLABLE_PLANS, type CheckoutRequest, type CheckoutResult, type PaymentAdapter, type ProviderEvent,
  type SellablePlan,
} from './types.ts'

export const PADDLE_SIGNATURE_HEADER = 'Paddle-Signature'
export type PaddleEnvironment = 'sandbox' | 'production'

const PaddleSubscription = z.object({
  id: z.string(),
  status: z.enum(['trialing', 'active', 'past_due', 'paused', 'canceled']),
  customer_id: z.string().nullable().optional(),
  custom_data: z.record(z.string(), z.unknown()).nullable().optional(),
  items: z.array(z.object({ price: z.object({ id: z.string() }) })).min(1),
  current_billing_period: z.object({ starts_at: z.string(), ends_at: z.string() }).nullable().optional(),
  scheduled_change: z.object({ action: z.string() }).nullable().optional(),
})

const PaddleEnvelope = z.object({
  event_id: z.string().min(1),
  event_type: z.string().min(1),
  occurred_at: z.string(),
  data: z.unknown(),
})

/** Price map from the PADDLE_PRICE_IDS secret: {"research_monthly":"pri_...", ...}. */
export function parsePriceIds(json: string | undefined): Record<SellablePlan, string> {
  const schema = z.object(Object.fromEntries(SELLABLE_PLANS.map((p) => [p, z.string().startsWith('pri_')])) as
    Record<SellablePlan, z.ZodString>)
  try {
    return schema.parse(JSON.parse(json ?? '')) as Record<SellablePlan, string>
  } catch {
    throw new BillingError('not_configured', 'PADDLE_PRICE_IDS must map every sellable plan to a pri_ id.')
  }
}

export function normalizePaddleEvent(raw: string, priceIds: Record<SellablePlan, string>): ProviderEvent {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    throw new BillingError('invalid_payload', 'Body is not JSON.')
  }
  const env = PaddleEnvelope.safeParse(json)
  if (!env.success) throw new BillingError('invalid_payload', 'Not a Paddle event.')
  const e = env.data
  const base = { provider: 'paddle' as const, event_id: e.event_id, event_type: e.event_type, payload: json, raw }
  if (!e.event_type.startsWith('subscription.')) return { ...base, subscription: null }

  const sub = PaddleSubscription.safeParse(e.data)
  if (!sub.success) throw new BillingError('invalid_payload', `Unexpected subscription payload: ${sub.error.issues[0]?.message}`)
  const s = sub.data
  const priceId = s.items[0]!.price.id
  const planCode = (Object.entries(priceIds) as [SellablePlan, string][]).find(([, id]) => id === priceId)?.[0]
  if (!planCode) throw new BillingError('invalid_payload', `Unknown Paddle price ${priceId}.`)
  const userId = s.custom_data?.['user_id']

  return {
    ...base,
    subscription: {
      provider_subscription_id: s.id,
      provider_customer_id: s.customer_id ?? null,
      user_id: typeof userId === 'string' && z.string().uuid().safeParse(userId).success ? userId : null,
      plan_code: planCode,
      status: s.status,
      current_period_start: s.current_billing_period?.starts_at ?? null,
      current_period_end: s.current_billing_period?.ends_at ?? null,
      cancel_at_period_end: s.scheduled_change?.action === 'cancel',
      occurred_at: e.occurred_at,
    },
  }
}

export interface PaddleConfig {
  apiKey: string
  webhookSecret: string
  environment: PaddleEnvironment
  priceIds: Record<SellablePlan, string>
  /** Persists the customer ↔ user mapping (billing_customers). */
  rememberCustomer: (userId: string, customerId: string) => Promise<void>
}

export class PaddleAdapter implements PaymentAdapter {
  readonly name = 'paddle' as const
  private readonly base: string
  private readonly cfg: PaddleConfig

  constructor(cfg: PaddleConfig) {
    this.cfg = cfg
    const expected = cfg.environment === 'production' ? 'pdl_live_' : 'pdl_sdbx_'
    if (!cfg.apiKey.startsWith(expected)) {
      throw new BillingError('not_configured', `PADDLE_API_KEY does not match PADDLE_ENVIRONMENT=${cfg.environment}.`)
    }
    this.base = cfg.environment === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com'
  }

  async parseWebhook(rawBody: string, headers: Headers, now?: Date): Promise<ProviderEvent> {
    if (!(await verifySignature(this.cfg.webhookSecret, headers.get(PADDLE_SIGNATURE_HEADER), rawBody, now))) {
      throw new BillingError('invalid_signature', 'Invalid signature.')
    }
    return normalizePaddleEvent(rawBody, this.cfg.priceIds)
  }

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    const customerId = await this.findOrCreateCustomer(req.email, req.userId)
    await this.cfg.rememberCustomer(req.userId, customerId)
    const txn = await this.api<{ id: string }>('POST', '/transactions', {
      items: [{ price_id: this.cfg.priceIds[req.planCode], quantity: 1 }],
      customer_id: customerId,
      custom_data: { user_id: req.userId, plan_code: req.planCode },
    })
    return { kind: 'overlay', transactionId: txn.id }
  }

  async portalUrl(customerId: string, subscriptionId: string): Promise<string | null> {
    const session = await this.api<{ urls: { general: { overview: string } } }>(
      'POST', `/customers/${encodeURIComponent(customerId)}/portal-sessions`, { subscription_ids: [subscriptionId] })
    return session.urls.general.overview
  }

  private async findOrCreateCustomer(email: string, userId: string): Promise<string> {
    const found = await this.api<{ id: string }[]>('GET', `/customers?email=${encodeURIComponent(email)}`)
    if (found[0]) return found[0].id
    const created = await this.api<{ id: string }>('POST', '/customers', { email, custom_data: { user_id: userId } })
    return created.id
  }

  private async api<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await fetch(this.base + path, {
      method,
      headers: { Authorization: `Bearer ${this.cfg.apiKey}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const json = (await res.json().catch(() => null)) as { data?: T; error?: { code?: string; detail?: string } } | null
    if (!res.ok || !json || json.data === undefined) {
      throw new BillingError('provider_error', `Paddle ${method} ${path.split('?')[0]} → ${res.status} ${json?.error?.code ?? ''}`)
    }
    return json.data
  }
}
