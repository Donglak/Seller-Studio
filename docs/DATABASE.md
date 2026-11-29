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
| Billing | `subscriptions` | provider ids, status, period, cancel_at_period_end | read own |
| | `credit_wallets` | balance ≥ 0 | read own |
| | `credit_transactions` | ledger: amount, balance_after, type, idempotency_key | read own |
| | `payment_events` | unique (provider, event_id) for webhook idempotency | none |
| AI | `ai_jobs` | queued/processing/completed/failed; in Realtime publication | read own |
| | `ai_usage_logs` | tokens, cost_usd, latency | none |
| Growth | `leads`, `user_events`, `waitlist_entries`, `recommendations` | | insert own events/waitlist |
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
- `is_workspace_member(workspace) → bool` — RLS helper (security definer).
- `handle_new_user()` trigger — profile, workspace, membership, wallet, signup credits, convert lead.

## Idempotency keys
`signup:<user>` · `job:<job_id>` · `job:<job_id>:refund` · `period:<subscription_id>:<yyyy-mm>` · `admin:<audit_id>`
