import { describe, expect, it } from 'vitest'
import {
  parseSignatureHeader, signatureHeader, verifySignature, SIGNATURE_TOLERANCE_SECONDS,
} from '../../supabase/functions/_shared/billing/signature'
import { DevAdapter, devActivationEvent, normalizeDevEvent } from '../../supabase/functions/_shared/billing/dev'
import { normalizePaddleEvent, parsePriceIds, PaddleAdapter } from '../../supabase/functions/_shared/billing/paddle'
import { BillingError, CheckoutInput } from '../../supabase/functions/_shared/billing/types'

const SECRET = 'test_secret'
const USER = '11111111-1111-4111-8111-111111111111'
const PRICES = { research_monthly: 'pri_rm', research_yearly: 'pri_ry', founding_monthly: 'pri_fm' }

describe('webhook signatures', () => {
  it('accepts a valid signature and rejects tampering', async () => {
    const now = new Date('2026-12-01T00:00:00Z')
    const header = await signatureHeader(SECRET, '{"a":1}', now)
    expect(await verifySignature(SECRET, header, '{"a":1}', now)).toBe(true)
    expect(await verifySignature(SECRET, header, '{"a":2}', now)).toBe(false)
    expect(await verifySignature('other', header, '{"a":1}', now)).toBe(false)
  })

  it('rejects replays outside the tolerance window', async () => {
    const signedAt = new Date('2026-12-01T00:00:00Z')
    const header = await signatureHeader(SECRET, 'x', signedAt)
    const late = new Date(signedAt.getTime() + (SIGNATURE_TOLERANCE_SECONDS + 1) * 1000)
    expect(await verifySignature(SECRET, header, 'x', late)).toBe(false)
  })

  it('parses rotated secrets (multiple h1) and rejects malformed headers', async () => {
    const now = new Date()
    const good = await signatureHeader(SECRET, 'x', now)
    const rotated = `${good.split(';')[0]};h1=deadbeef;${good.split(';')[1]}`
    expect(parseSignatureHeader(rotated)?.signatures).toHaveLength(2)
    expect(await verifySignature(SECRET, rotated, 'x', now)).toBe(true)
    expect(parseSignatureHeader('h1=abc')).toBeNull()
    expect(parseSignatureHeader(null)).toBeNull()
  })
})

describe('checkout input', () => {
  it('allows only sellable plans', () => {
    expect(CheckoutInput.safeParse({ plan_code: 'research_monthly' }).success).toBe(true)
    expect(CheckoutInput.safeParse({ plan_code: 'free' }).success).toBe(false)
    expect(CheckoutInput.safeParse({ plan_code: 'all_in_one_monthly' }).success).toBe(false)
    expect(CheckoutInput.safeParse({ plan_code: 'research_monthly', price: 0 }).success).toBe(false)
  })
})

describe('dev provider', () => {
  it('activation event covers one billing interval', () => {
    const now = new Date('2026-01-31T00:00:00Z')
    const monthly = devActivationEvent({ userId: USER, email: 'a@b.c', planCode: 'research_monthly' }, now)
    expect(monthly.data.status).toBe('active')
    expect(monthly.data.period_end).toBe('2026-02-28T00:00:00.000Z') // clamped to month end
    const yearly = devActivationEvent({ userId: USER, email: 'a@b.c', planCode: 'research_yearly' }, now)
    expect(yearly.data.period_end).toBe('2027-01-31T00:00:00.000Z')
  })

  it('verifies and normalizes signed events', async () => {
    const raw = JSON.stringify(devActivationEvent({ userId: USER, email: 'a@b.c', planCode: 'founding_monthly' }))
    const headers = new Headers({ 'Dev-Signature': await signatureHeader(SECRET, raw) })
    const ev = await new DevAdapter(SECRET).parseWebhook(raw, headers)
    expect(ev.provider).toBe('dev')
    expect(ev.subscription).toMatchObject({ user_id: USER, plan_code: 'founding_monthly', status: 'active' })
    await expect(new DevAdapter('wrong').parseWebhook(raw, headers)).rejects.toBeInstanceOf(BillingError)
  })

  it('rejects malformed events', () => {
    expect(() => normalizeDevEvent('not json')).toThrow(BillingError)
    expect(() => normalizeDevEvent('{"event_id":"x"}')).toThrow(BillingError)
  })
})

describe('paddle adapter', () => {
  const event = (data: unknown, type = 'subscription.updated') => JSON.stringify({
    event_id: 'evt_1', event_type: type, occurred_at: '2026-12-01T10:00:00.123456Z', notification_id: 'ntf_1', data,
  })
  const sub = {
    id: 'sub_1', status: 'active', customer_id: 'ctm_1', custom_data: { user_id: USER },
    items: [{ price: { id: 'pri_ry' }, quantity: 1 }],
    current_billing_period: { starts_at: '2026-12-01T10:00:00Z', ends_at: '2027-12-01T10:00:00Z' },
    scheduled_change: null,
  }

  it('maps a subscription event to provider-neutral state', () => {
    const ev = normalizePaddleEvent(event(sub), PRICES)
    expect(ev.subscription).toEqual({
      provider_subscription_id: 'sub_1', provider_customer_id: 'ctm_1', user_id: USER, plan_code: 'research_yearly',
      status: 'active', current_period_start: '2026-12-01T10:00:00Z', current_period_end: '2027-12-01T10:00:00Z',
      cancel_at_period_end: false, occurred_at: '2026-12-01T10:00:00.123456Z',
    })
  })

  it('handles scheduled cancel, missing custom_data and canceled periods', () => {
    const ev = normalizePaddleEvent(event({
      ...sub, status: 'canceled', custom_data: null, current_billing_period: null, scheduled_change: { action: 'cancel' },
    }), PRICES)
    expect(ev.subscription).toMatchObject({ user_id: null, status: 'canceled', current_period_start: null, cancel_at_period_end: true })
  })

  it('ignores non-subscription events and rejects unknown prices', () => {
    expect(normalizePaddleEvent(event({ id: 'txn_1' }, 'transaction.completed'), PRICES).subscription).toBeNull()
    expect(() => normalizePaddleEvent(event({ ...sub, items: [{ price: { id: 'pri_other' } }] }), PRICES)).toThrow(/Unknown Paddle price/)
  })

  it('validates config', () => {
    expect(() => parsePriceIds('{"research_monthly":"pri_a"}')).toThrow(BillingError)
    expect(parsePriceIds(JSON.stringify(PRICES))).toEqual(PRICES)
    const cfg = { webhookSecret: SECRET, priceIds: PRICES, rememberCustomer: async () => {} }
    expect(() => new PaddleAdapter({ ...cfg, apiKey: 'pdl_live_apikey_x', environment: 'sandbox' })).toThrow(/does not match/)
    expect(() => new PaddleAdapter({ ...cfg, apiKey: 'pdl_sdbx_apikey_x', environment: 'sandbox' })).not.toThrow()
  })
})
