# Security review — Sprint 7 (2026-12-01)

Scope: database grants/RLS, Edge Functions, auth flows, payments, funnel, frontend, dependencies, secrets.
Invariants are enforced by `supabase/tests/database/security.test.sql` (runs in CI) — keep it green when adding tables or functions.

## Fixed in Sprint 7
| # | Finding | Severity | Fix |
|---|---|---|---|
| S-1 | Client roles (`anon`, `authenticated`) held **TRUNCATE**, REFERENCES and TRIGGER on 16 tables (Supabase default grants), incl. `credit_transactions`, `subscriptions`. Not reachable through PostgREST/RPC today, but TRUNCATE bypasses RLS. | Medium (defense in depth) | Revoked; default privileges for future tables changed (`20261201000003_grants_hardening.sql`). |
| S-2 | `anon` had INSERT/UPDATE/DELETE on 6 tables; `authenticated` had table-level writes not covered by any policy. RLS blocked them. | Low | Least-privilege grants: client writes = `user_events` insert, `workspaces.name`, `product_ideas.is_saved`, profile display fields, `recommendations.status`. |
| S-3 | Clients could insert any `user_events` name (e.g. forge `purchase_completed`) into the cross-sell input. | Low | Insert policy limited to UI events (`dashboard_viewed`, `idea_saved`, `create_product_clicked`, `upgrade_prompt_*`). Lifecycle events come only from SQL functions. |
| S-4 | `projects` writable by workspace members though only SQL functions create them. | Low | Client write policy removed (read only). |
| S-5 | Edge Functions answered CORS `*`. | Low | `withCors()` echoes only `ALLOWED_ORIGINS` / `APP_URL`; webhook has no CORS. |
| S-6 | Post-login redirect taken from router state without validation. | Low | `safeRedirectPath()` accepts in-app paths only. |
| S-7 | No security headers for the static app. | Medium | `public/_headers` (Cloudflare Pages): HSTS, nosniff, frame DENY, referrer, permissions policy, CSP **report-only**. |
| S-8 | Trigger function `handle_new_user` and RLS helper executable by `anon`. | Info | Revoked (`is_workspace_member` stays for `authenticated`). |

## Verified (no change needed)
- **RLS on every table**; service-only tables (`payment_events`, `ai_usage_logs`, `leads`, `audit_logs`, `billing_customers`, `anonymous_reports`, `email_log`) are not even readable by clients.
- **SECURITY DEFINER functions** all pin `search_path`; client-callable set = `my_modules`, `my_allows_deep`, `join_waitlist`, `is_workspace_member`.
- **Billing/credits** written only by SQL functions behind the service role; credits never negative; ledger always equals balance (pgTAP); webhooks signature-verified (HMAC-SHA256, 300 s replay window, timing-safe) and idempotent; dev provider refused on `https://` projects.
- **Secrets**: only `VITE_*` public values in the bundle (Supabase anon key, Paddle client-side token, Turnstile site key); provider keys only in function secrets; `.env` files gitignored; commits scanned for key patterns.
- **Free Tool**: Turnstile server-verified, per-IP and global daily caps, IPs stored as salted hashes, claim tokens stored as sha256, full report never sent before the email gate, unclaimed reports purged.
- **AI**: output validated with Zod before saving; user-pasted data only influences the requesting user's own report; React escapes all rendered text (no `dangerouslySetInnerHTML`); emails escape user values.
- **Dependencies**: `npm audit --omit=dev` → 0 vulnerabilities (2026-12-01).
- **Logs**: no emails or tokens in function logs (console email provider masks addresses).

## Open — before / at launch (Sprint 8)
1. Switch CSP from `Content-Security-Policy-Report-Only` to enforcing after checking staging (Supabase, Paddle overlay, Turnstile, PostHog, Sentry).
2. Real Turnstile widget keys; production `ALLOWED_ORIGINS` / `APP_URL`; production URLs in Supabase Auth redirect allowlist.
3. Supabase dashboard: leaked-password protection, email rate limits, custom SMTP (Resend, verified domain — D-11/D-36), Pro plan backups/PITR.
4. Paddle live: new webhook secret + API key (`pdl_live_`), destination with only `subscription.*` + `transaction.completed`.
5. Rotate any key that was ever pasted outside a secrets store; least-privilege Paddle API key permissions.
6. Later: MFA for admin accounts (R1.1 admin), audit-log writes for admin credit adjustments.
