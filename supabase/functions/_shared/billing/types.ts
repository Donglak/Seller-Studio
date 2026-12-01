// Provider-neutral billing types (CLAUDE.md rule 7: no Paddle types outside the Paddle adapter).
// Pure TS + zod only: imported by Edge Functions and by Vitest.
import { z } from 'zod'

/** Plans that can be bought in R1.0 (D-12). The DB `plans.active` flag is checked as well. */
export const SELLABLE_PLANS = ['research_monthly', 'research_yearly', 'founding_monthly'] as const
export type SellablePlan = (typeof SELLABLE_PLANS)[number]

export const CheckoutInput = z.object({ plan_code: z.enum(SELLABLE_PLANS) }).strict()
export type CheckoutInput = z.infer<typeof CheckoutInput>

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'paused' | 'canceled'
export type ProviderName = 'paddle' | 'dev'

/** Normalized subscription state; the shape `billing_apply_event(p_sub)` expects. */
export interface SubscriptionState {
  provider_subscription_id: string
  provider_customer_id: string | null
  user_id: string | null
  plan_code: string
  status: SubscriptionStatus
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  occurred_at: string
}

/** A verified provider event, ready to be stored in payment_events and applied. */
export interface ProviderEvent {
  provider: ProviderName
  event_id: string
  event_type: string
  payload: unknown
  raw: string
  /** null ⇒ not a subscription change (stored and marked processed, nothing applied). */
  subscription: SubscriptionState | null
}

export type CheckoutResult =
  | { kind: 'immediate'; event: ProviderEvent }          // dev: activate without a payment page
  | { kind: 'overlay'; transactionId: string }            // paddle: client opens Paddle.js with this id

export interface CheckoutRequest {
  userId: string
  email: string
  planCode: SellablePlan
}

export interface PaymentAdapter {
  readonly name: ProviderName
  /** Verifies the signature of a raw webhook body and normalizes it. Throws BillingError('invalid_signature'). */
  parseWebhook(rawBody: string, headers: Headers, now?: Date): Promise<ProviderEvent>
  createCheckout(req: CheckoutRequest): Promise<CheckoutResult>
  /** Self-service portal (update card, cancel). null ⇒ provider has none. */
  portalUrl(customerId: string, subscriptionId: string): Promise<string | null>
}

export type BillingErrorCode = 'invalid_signature' | 'invalid_payload' | 'not_configured' | 'provider_error'

export class BillingError extends Error {
  readonly code: BillingErrorCode
  constructor(code: BillingErrorCode, message: string) {
    super(message)
    this.code = code
  }
}
