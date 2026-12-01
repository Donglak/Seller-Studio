// Dev payment provider (D-23): local/test only. Checkout activates the subscription immediately;
// lifecycle events (renew, cancel, past_due, duplicates) are sent by scripts/dev-billing.mjs,
// signed like Paddle with DEV_WEBHOOK_SECRET in the `Dev-Signature` header.
import { z } from 'zod'
import { verifySignature } from './signature.ts'
import {
  BillingError, type CheckoutRequest, type CheckoutResult, type PaymentAdapter, type ProviderEvent,
} from './types.ts'

export const DEV_SIGNATURE_HEADER = 'Dev-Signature'

export const DevEvent = z.object({
  event_id: z.string().min(1),
  event_type: z.string().min(1),
  occurred_at: z.string().datetime({ offset: true }),
  data: z.object({
    subscription_id: z.string().min(1),
    customer_id: z.string().nullable().default(null),
    user_id: z.string().uuid().nullable().default(null),
    plan_code: z.string().min(1),
    status: z.enum(['trialing', 'active', 'past_due', 'paused', 'canceled']),
    period_start: z.string().datetime({ offset: true }).nullable().default(null),
    period_end: z.string().datetime({ offset: true }).nullable().default(null),
    cancel_at_period_end: z.boolean().default(false),
  }),
})
export type DevEvent = z.infer<typeof DevEvent>

export function normalizeDevEvent(raw: string): ProviderEvent {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    throw new BillingError('invalid_payload', 'Body is not JSON.')
  }
  const parsed = DevEvent.safeParse(json)
  if (!parsed.success) throw new BillingError('invalid_payload', parsed.error.issues[0]?.message ?? 'Invalid event.')
  const e = parsed.data
  return {
    provider: 'dev',
    event_id: e.event_id,
    event_type: e.event_type,
    payload: json,
    raw,
    subscription: e.event_type.startsWith('subscription.')
      ? {
          provider_subscription_id: e.data.subscription_id,
          provider_customer_id: e.data.customer_id,
          user_id: e.data.user_id,
          plan_code: e.data.plan_code,
          status: e.data.status,
          current_period_start: e.data.period_start,
          current_period_end: e.data.period_end,
          cancel_at_period_end: e.data.cancel_at_period_end,
          occurred_at: e.occurred_at,
        }
      : null,
  }
}

/** Adds whole months, clamping to the target month's last day (Jan 31 + 1 month = Feb 28). */
export function addMonthsClamped(from: Date, months: number): Date {
  const d = new Date(from)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d
}

export function devActivationEvent(req: CheckoutRequest, now = new Date()): DevEvent {
  const end = addMonthsClamped(now, req.planCode.endsWith('_yearly') ? 12 : 1)
  return {
    event_id: `dev_evt_${crypto.randomUUID()}`,
    event_type: 'subscription.activated',
    occurred_at: now.toISOString(),
    data: {
      subscription_id: `dev_sub_${crypto.randomUUID()}`,
      customer_id: `dev_ctm_${req.userId}`,
      user_id: req.userId,
      plan_code: req.planCode,
      status: 'active',
      period_start: now.toISOString(),
      period_end: end.toISOString(),
      cancel_at_period_end: false,
    },
  }
}

export class DevAdapter implements PaymentAdapter {
  readonly name = 'dev' as const
  private readonly webhookSecret: string
  constructor(webhookSecret: string) {
    this.webhookSecret = webhookSecret
  }

  async parseWebhook(rawBody: string, headers: Headers, now?: Date): Promise<ProviderEvent> {
    if (!(await verifySignature(this.webhookSecret, headers.get(DEV_SIGNATURE_HEADER), rawBody, now))) {
      throw new BillingError('invalid_signature', 'Invalid signature.')
    }
    return normalizeDevEvent(rawBody)
  }

  createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    return Promise.resolve({ kind: 'immediate', event: normalizeDevEvent(JSON.stringify(devActivationEvent(req))) })
  }

  portalUrl(): Promise<string | null> {
    return Promise.resolve(null)
  }
}
