# Billing

Provider: **Paddle** (Merchant of Record) behind `PaymentAdapter` — sandbox during development. Fallback: Lemon Squeezy.
⚠️ D-20: verify Paddle onboarding for an individual / household business in Vietnam and payout method before Sprint 5.

## Plans sold in R1.0
| code | price | credits/month | deep | modules |
|---|---|---|---|---|
| free | $0 | 3 | no | research |
| research_monthly | $9.99/mo | 60 | yes | research |
| research_yearly | $79/yr | 60 | yes | research |
| founding_monthly | $29/mo | 150 | yes | all six (as they launch) |
Inactive (seeded): creator, education, seller_pro, all_in_one (monthly/yearly).

## Webhook flow
1. Verify signature. 2. Insert `payment_events(provider, event_id)` — conflict ⇒ return 200, stop. 3. Normalize event via adapter. 4. Upsert `subscriptions`. 5. On activation/renewal: `credit_reset_period(user, plan.credits_per_period, 'period:<sub>:<yyyy-mm>')`. 6. Mark `processed_at`; on error store `error` and return 500 so Paddle retries.

## Lifecycle rules
Upgrade/downgrade: provider proration. Cancel: `cancel_at_period_end`, access until `current_period_end`. Failed payment: `past_due` (access kept during Paddle dunning) → `canceled`. Refund: subscription canceled per provider event; ledger untouched (history preserved). Never delete billing rows.
