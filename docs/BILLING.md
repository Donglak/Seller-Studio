# Billing

Provider-neutral `PaymentAdapter` (`supabase/functions/_shared/billing/`) with two implementations:
- **paddle** — Paddle Billing (Merchant of Record). Sandbox during development, live at launch (D-23, D-27).
- **dev** — local only: checkout activates immediately; lifecycle events come from `scripts/dev-billing.mjs`. Refused on any `https://` project.

Fallback provider if Paddle rejects the account: Lemon Squeezy (new adapter, no schema change).
⚠️ D-20: Paddle account verification (individual / household business in Vietnam, payout) is still pending.

## Plans sold in R1.0
| code | price | credits/month | deep | modules |
|---|---|---|---|---|
| free | $0 | 3 | no | research |
| research_monthly | $9.99/mo | 60 | yes | research |
| research_yearly | $79/yr | 60 (granted monthly) | yes | research |
| founding_monthly | $29/mo | 150 | yes | all six (as they launch) |
Inactive (seeded): creator, education, seller_pro, all_in_one (monthly/yearly). Sellable codes: `SELLABLE_PLANS` in `_shared/billing/types.ts`.

## Checkout
1. `/pricing` → `create-checkout { plan_code }` (JWT). Rejects inactive/unsellable plans and users who already have a live plan (409).
2. **paddle**: find-or-create the Paddle customer by email → store `billing_customers` → `POST /transactions` with `custom_data { user_id, plan_code }` → return `transaction_id` → the browser opens the Paddle.js overlay (`src/core/subscription/providers/paddle/openCheckout.ts`, lazy-loaded) → on `checkout.completed` the app goes to `/billing?checkout=success`, which polls until the webhook has activated the plan.
   **dev**: a signed `subscription.activated` event is built and processed in the same request.
3. Plan changes (upgrade/downgrade) inside the app are not built yet; the webhook already handles them (new plan ⇒ credits reset to the new allowance).

## Webhook flow (`payment-webhook`, `verify_jwt = false`)
1. Pick the adapter by header (`Paddle-Signature` / `Dev-Signature`) and verify: HMAC-SHA256 over `ts + ":" + rawBody`, timing-safe, replay window 300 s, multiple `h1` accepted (secret rotation).
2. Normalize: only `subscription.*` events change state; others are stored and marked processed. Paddle price id → plan code via `PADDLE_PRICE_IDS`.
3. Insert `payment_events(provider, event_id)`; conflict + already processed ⇒ 200 `duplicate`; conflict + unprocessed (earlier failure) ⇒ process again.
4. `billing_apply_event()` (one SQL transaction): out-of-order guard (`last_event_at`), upsert `subscriptions`, user from existing row → `custom_data.user_id` → `billing_customers`, business events, credit grant, `processed_at`.
5. On error: store `payment_events.error`, return 500 so the provider retries.

## Credits (D-13)
`credit_grant_for_user()` is the only grant path, called by the webhook and hourly by pg_cron (`credit_grant_due`). Key `period:<user>:<plan>:<cycle start>` makes it idempotent across both.
- active/trialing: allowance at each monthly cycle from `current_period_start` (a yearly plan gets 12 grants); never past `current_period_end`.
- past_due: no new grant, existing balance and access kept during dunning.
- no live plan: Free allowance monthly from sign-up.
Reset = set balance to the allowance (no rollover).

## Lifecycle rules
Cancel: `cancel_at_period_end`, access until `current_period_end` (Paddle sends `canceled` at the end). Failed payment: `past_due` (access kept) → `active` on recovery or `canceled`. Refund: subscription canceled per provider event; ledger untouched. Never delete billing rows. Self-service (card, cancel): `billing-portal` → Paddle customer portal.

## Configuration
Edge Function secrets (`supabase/functions/.env` locally, `supabase secrets set` in production):
| name | value |
|---|---|
| `PAYMENT_PROVIDER` | `paddle` (default), `dev` (local only) or `off` (kill switch: no new checkouts, webhooks still processed) |
| `DEV_WEBHOOK_SECRET` | random string, local only |
| `PADDLE_ENVIRONMENT` | `sandbox` or `production` (API key prefix must match: `pdl_sdbx_` / `pdl_live_`) |
| `PADDLE_API_KEY` | API key with customer.read/write, transaction.write, customer_portal_session.write |
| `PADDLE_WEBHOOK_SECRET` | secret of the notification destination |
| `PADDLE_PRICE_IDS` | `{"research_monthly":"pri_…","research_yearly":"pri_…","founding_monthly":"pri_…"}` |
Frontend (public): `VITE_PADDLE_CLIENT_TOKEN` (client-side token — safe to publish), `VITE_PADDLE_ENVIRONMENT`.

## Paddle Sandbox setup (local)
1. sandbox-vendors.paddle.com → Catalog → Products: create *Research* (prices $9.99/month and $79/year) and *Founding Member* ($29/month), tax category *Standard digital goods*. Copy the three `pri_…` ids into `PADDLE_PRICE_IDS`.
2. Developer tools → Authentication: create an API key (sandbox) and a client-side token.
3. Checkout → Checkout settings: set the default payment link (e.g. `http://127.0.0.1:5173/pricing`).
4. Public URL for the webhook: `cloudflared tunnel --url http://127.0.0.1:54321` → Developer tools → Notifications → new destination `https://<tunnel>/functions/v1/payment-webhook`, events `subscription.*` (+ `transaction.completed`). Copy its secret into `PADDLE_WEBHOOK_SECRET`.
5. `PAYMENT_PROVIDER=paddle`, restart `supabase functions serve`, test with Paddle's test card.

## Dev provider (local)
```bash
# buy from /pricing with PAYMENT_PROVIDER=dev, then:
node scripts/dev-billing.mjs renew    <email>   # new cycle → credits reset
node scripts/dev-billing.mjs cancel   <email>   # cancel at period end
node scripts/dev-billing.mjs past_due <email>   # failed payment
node scripts/dev-billing.mjs end      <email>   # canceled
node scripts/dev-billing.mjs replay   <email>   # resend last event → "duplicate"
```
