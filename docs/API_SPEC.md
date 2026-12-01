# API Spec (internal Edge Functions — not Etsy endpoints)

Simple reads (profile, workspaces, reports, credits, plans) go through supabase-js + RLS. Edge Functions handle anything privileged.

| Function | Method | Auth | Purpose |
|---|---|---|---|
| `research-generate` | POST | JWT | Validate input, check entitlement (deep needs `allows_deep`), reserve credits, create `ai_jobs`, process in background |
| `free-tool` | POST | anon key + Turnstile | `{ keyword, category?, target_market?, turnstile_token }` → synchronous Lite run → `{ claim_token, preview }` (score, summary, 2 ideas, hidden counts, warnings/risks). 403 `verification_failed`, 429 `free_tool_limit` / `free_tool_busy`, 502 `generation_failed` |
| `free-tool-lead` | POST | anon key | `{ claim_token, email }` → lead stored; the browser then calls `auth.signInWithOtp` with `emailRedirectTo=/claim?token=…`. 404 `claim_not_found` |
| `claim-report` | POST | JWT | `{ claim_token }` → `{ report_id }` in the caller's workspace; idempotent. 404 `claim_not_found`, 409 `already_claimed` |
| `send-welcome` | POST | JWT (verified email) | Sends the welcome email once (`email_log`) → `{ status: 'sent' | 'already_sent' }` |
| `create-checkout` | POST | JWT | `{ plan_code }` → Paddle: `{ provider:'paddle', transaction_id }` (client opens Paddle.js); dev: `{ provider:'dev', status }`. 409 `already_subscribed` if a live plan exists |
| `payment-webhook` | POST | provider signature (`verify_jwt=false`) | Idempotent event processing → subscriptions + credits. 200 `{status}`; 401 bad signature; 500 ⇒ provider retries |
| `billing-portal` | POST | JWT | `{ url }` of Paddle customer portal; 400 `not_supported` for dev; 404 `no_subscription` |

## research-generate
Request:
```json
{ "workspace_id": "uuid", "keyword": "kids activity book", "category": "Kids Education",
  "target_market": "US", "target_audience": "parents of 6-8 year olds",
  "depth": "lite", "pasted_data": "optional CSV/text" }
```
Response `202`:
```json
{ "job_id": "uuid", "status": "queued", "credits_reserved": 1 }
```
Errors: `400 invalid_input` · `402 insufficient_credits` · `403 not_entitled` · `429 rate_limited`.
Client then subscribes to `ai_jobs` row (Realtime) and reads `research_reports` by `result_ref`.
