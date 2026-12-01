# Database

Migrations: `supabase/migrations/`. Tests: `supabase/tests/database/`. Reference data (modules, plans) is a migration; `seed.sql` is local test data only.

## Tables
| Group | Table | Notes | Client access |
|---|---|---|---|
| Catalog | `modules` | 6 apps; `slug` matches `src/core/modules/registry.ts` | read |
| | `plans` | price_cents, interval, credits_per_period, allows_deep, provider_price_id, active | read (active) |
| | `plan_modules` | plan ↔ module entitlements | read |
| Users | `profiles` | 1:1 auth.users; `is_admin` | read/update own (name, avatar, language) |
| | `workspaces`, `workspace_members` | default workspace created on sign-up | member read; owner update |
| Content | `projects` | hand-off object between modules | member all |
| | `research_reports` | report_json, depth, score, prompt_version, model | member read |
| | `product_ideas` | `is_saved` user-editable | member read, update is_saved |
| Billing | `subscriptions` | provider (`paddle`/`dev`/`internal`) ids, status, period, cancel_at_period_end, `last_event_at`; max one live (trialing/active/past_due) per user | read own |
| | `billing_customers` | (provider, provider_customer_id) → user; written by create-checkout | none |
| | `credit_wallets` | balance ≥ 0 | read own |
| | `credit_transactions` | ledger: amount, balance_after, type, idempotency_key | read own |
| | `payment_events` | unique (provider, event_id) for webhook idempotency | none |
| AI | `ai_jobs` | queued/processing/completed/failed; in Realtime publication | read own |
| | `ai_usage_logs` | tokens, cost_usd, latency | none |
| Growth | `leads`, `user_events`, `waitlist_entries`, `recommendations` | | insert own events/waitlist |
| Funnel | `anonymous_reports` | Free Tool runs: claim_token_hash, ip_hash (sha256 salt:ip, no raw IP), full report + ideas, email, claimed_by/claimed_report_id, expires 7 days; purged 7 days after expiry | none |
| | `email_log` | (user_id, template) unique — transactional emails sent once | none |
| Beta | `feedback` | message 3–2000 chars, page; written only via `submit_feedback()` | none (service role reads) |
| System | `audit_logs` | | none |

## Functions
- `credit_apply(user, amount, type, key, ref?, desc?) → balance` — only mutation path; idempotent on key; raises `insufficient_credits` (P0001). service_role only.
- `credit_reset_period(user, allowance, key) → balance` — monthly reset, no rollover. service_role only.
- `user_modules(user) → setof slug` — free plan modules + active/trialing/past_due subscriptions. **service_role only** (Edge Functions).
- `my_modules() → setof slug` — the caller's entitlements; the only entitlement RPC clients may call.
- `join_waitlist(slug) → bool` — idempotent; planned modules only; also logs `waitlist_joined`. Direct inserts into `waitlist_entries` are blocked.
- `user_events.event_name` must match `^[a-z][a-z0-9_]{2,63}$`.
- `user_allows_deep(user)` (service role) / `my_allows_deep()` (client) — plan permits Deep reports.
- Research job lifecycle (service role only, all atomic):
  - `research_create_job(user, workspace, title, job_type, cost, input) → (job_id, project_id)` — membership check, max 2 in-flight jobs (`too_many_jobs` P0003), credit reserve (`insufficient_credits` P0001), project + job rows, `research_started` event.
  - `research_start_job(job)` — queued → processing.
  - `research_complete_job(job, report, score, prompt_version, model, ideas) → report_id` — idempotent; saves report + ideas, `research_completed` event.
  - `research_fail_job(job, error)` — idempotent; failed + refund (`job:<id>:refund`).
  - `research_fail_stale_jobs(user) → n` — fails + refunds jobs older than 10 minutes.
- Billing (service role only):
  - `billing_apply_event(payment_event_id, sub jsonb) → applied|duplicate|ignored|stale` — locks the `payment_events` row, skips processed/older events (`last_event_at`), upserts the subscription (user from existing row → `sub.user_id` → `billing_customers`), logs `purchase_completed` / `subscription_canceled`, grants credits, marks processed. Errors: `unknown_plan` P0005, `unknown_user` P0006.
  - `credit_grant_for_user(user, now?) → balance|null` — grants the current monthly cycle: live active/trialing plan from `current_period_start` (yearly plans get monthly grants, never past `current_period_end`); past_due ⇒ nothing; no live plan ⇒ Free allowance monthly from sign-up (month 0 = signup grant).
  - `credit_grant_due(now?) → n` — sweep over all wallets; scheduled hourly by pg_cron (`credit-grant-due`).
- Funnel (service role only):
  - `free_tool_start(ip_hash, token_hash, keyword, category, market, per_ip=1, daily_cap=300) → id` — advisory-locked limit checks; failed runs don't count. Errors `free_tool_ip_limit` P0007, `free_tool_daily_cap` P0008.
  - `free_tool_complete(id, report, ideas, score, prompt_version, model)` / `free_tool_fail(id, error)`.
  - `free_tool_set_lead(token_hash, email) → id` — email gate; upserts `leads (source free_tool)`, links existing users. `claim_not_found` P0002.
  - `free_tool_claim(user, token_hash) → research_report_id` — copies report + ideas into the user's first workspace, no credits; idempotent per user; `already_claimed` P0009; logs `free_report_claimed`.
  - `free_tool_purge()` — daily pg_cron (`free-tool-purge`).
- `submit_feedback(message, page?) → id` (authenticated) — max 10 per user per 24 h (`feedback_rate_limit` P0010).
- `is_workspace_member(workspace) → bool` — RLS helper (security definer).
- `handle_new_user()` trigger — profile, workspace, membership, wallet, signup credits, convert lead.

## Idempotency keys
`signup:<user>` · `job:<job_id>` · `job:<job_id>:refund` · `period:<user>:<plan_code>:<cycle start ISO UTC>` (shared by webhook + cron; plan change ⇒ new key) · `admin:<audit_id>`
