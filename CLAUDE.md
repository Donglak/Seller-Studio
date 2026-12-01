# Etsy Seller OS — Claude Code Instructions

**Always reply to the user in Vietnamese.** Code, comments, commit messages and technical docs are in English.

## Project
A unified SaaS ecosystem of six connected apps that help Etsy digital-product sellers go from idea → product → listing.
- Codename: **Etsy Seller OS** (repo/internal only). Public brand: **Seller Studio** (placeholder, `src/config/brand.ts`).
- **Never use "Etsy" in the public product name, domain, logo or app name** (Etsy trademark / API terms). "for Etsy sellers" in descriptive copy is OK.
- Business model: hybrid (single app, bundles, All-in-One), all subscription-based. Market: US/UK/CA/AU, English UI, USD.
- Release order: **App 01 Opportunity Finder first.** Apps 02–06 show "Coming soon" + waitlist and must never pretend to work.
- Source of truth for decisions: `docs/DECISIONS.md`. Read it before changing scope, pricing, credits or providers.

| # | Module slug | Name | Status |
|---|---|---|---|
| 01 | `research` | Opportunity Finder | R1.0 |
| 02 | `product-factory` | Product Factory | planned |
| 03 | `kids-creator` | Kids Activity Creator | planned |
| 04 | `listing-studio` | Listing & Mockup Studio | planned |
| 05 | `planner` | Planner Generator | planned |
| 06 | `art-studio` | Printable Art Studio | planned |

## Stack
React 19 + TypeScript (strict) + Vite · Tailwind CSS v4 (+ shadcn/ui when components are added) · React Router · TanStack Query · Zod
Supabase: Auth, Postgres + RLS, Storage, Edge Functions (Deno), Realtime · Claude API (Haiku 5.5 lite / Sonnet 5.5 deep)
Paddle (Merchant of Record) via `PaymentAdapter` · Resend · PostHog · Sentry · Cloudflare Turnstile · Cloudflare Pages · GitHub Actions

## Commands
```bash
npm run dev          # Vite dev server (http://127.0.0.1:5173)
npm run build        # typecheck + production build
npm run typecheck    # tsc --noEmit
npm test             # Vitest unit tests (tests/unit, src/**/*.test.ts)
supabase start       # local stack (Docker) — Studio at http://127.0.0.1:54323
supabase db reset    # re-apply all migrations + seed.sql
npm run test:db      # pgTAP tests in supabase/tests/database
supabase migration new <name>   # always create schema changes as new migrations
npm run db:types     # regenerate src/types/database.ts after every migration (supabase client is typed)
npm run typecheck:functions     # tsc over supabase/functions (no local Deno needed)
supabase functions serve --env-file <file with AI_PROVIDER=fake>   # E2E without API cost
supabase functions serve        # run Edge Functions locally
npm run functions:e2e           # functions with supabase/functions/e2e.env (fake AI, dev payments, test Turnstile)
npm run test:e2e                # Playwright smokes (needs supabase start + functions:e2e)
node scripts/ai-cost-report.mjs [days]   # AI cost per task + worst-case margin per plan
node scripts/dev-billing.mjs <renew|cancel|past_due|end|replay> <email>   # dev-provider lifecycle events (local)
```
Local auth emails (verify, magic link, reset) land in Mailpit: http://127.0.0.1:54324 (API: `/api/v1/messages`).
Local test account: `tests/e2e/fixtures.ts` — never use it outside the local stack.
CI (`.github/workflows/ci.yml`): typecheck + Vitest + build · `supabase db start` + pgTAP · Playwright smokes on the local stack.

## Auth
- `src/core/auth/AuthProvider.tsx` (session context), `guards.tsx` (`RequireAuth`, `GuestOnly`), `validation.ts` (Zod).
- PKCE flow; email links redirect back via `appUrl()`. Allowed redirect URLs are in `supabase/config.toml` (`additional_redirect_urls`) — add production URLs there and in the Supabase dashboard.
- Email confirmation is required; sign-up shows "check your email" and creates no session until verified.

## Architecture — Modular Monolith
One repo, one domain, one account, one billing system, one credit wallet, six modules.
```
src/
  app/        router, providers, layouts
  core/       shared platform: auth, workspace, subscription, entitlements, credits, ai, storage, analytics, recommendations, modules (registry)
  modules/    one folder per app (research/, product-factory/, …) — UI + module logic only
  pages/      top-level pages (landing, dashboard, coming soon, pricing…)
  components/ ui/ (shadcn), shared/
  config/     brand and static config
  strings/    ALL user-facing copy (en.ts) — no hard-coded UI strings in components
  lib/        clients (supabase), utils
supabase/
  migrations/ schema (never edit an applied migration — add a new one)
  functions/  Edge Functions: research-generate, create-checkout, payment-webhook, …
  tests/database/  pgTAP tests
docs/         BUSINESS_PLAN, PRODUCT_ARCHITECTURE, SRS, DATABASE, API_SPEC, AI_PIPELINE, BILLING, ROADMAP, DECISIONS
```
- Modules may import from `core/`, `components/`, `lib/`, `strings/`; **modules never import from other modules** — cross-module handoff (e.g. "Create this product" App01→App02) goes through shared tables (`projects`, `product_ideas`) and the router.
- Module slugs in `src/core/modules/registry.ts` must match `public.modules.slug`.
- Adding a module must not require changes to Core (NFR-006).

## Shared Core (use these, don't re-implement)
- Workspace: `useCurrentWorkspace`, `useRenameWorkspace`, `useProjects` — `src/core/workspace/useWorkspace.ts`
- Entitlements: `useEntitlements`, `<RequireModule slug>` — `src/core/entitlements/` (UI gate only; Edge Functions must re-check with `user_modules(p_user)` as service role). Clients call `my_modules()`, never `user_modules()`.
- Credits: `useCreditBalance`, `useCreditHistory` — `src/core/credits/`
- Waitlist: `useWaitlist(slug)` → RPC `join_waitlist(slug)` — `src/core/modules/useWaitlist.ts`
- Analytics: `track()` / `trackOncePerSession()` with names from `src/core/analytics/events.ts` only (DB enforces `^[a-z][a-z0-9_]{2,63}$`). Funnel events → PostHog; business events → PostHog + `user_events`. Identify by user id only — never email/PII.
- PostHog and Sentry are lazy-loaded and fully optional: no `VITE_POSTHOG_KEY` / `VITE_SENTRY_DSN` ⇒ no SDK download, no-op.
- Pages are lazy routes in `src/app/router/router.tsx`; add new pages the same way.

## Edge Functions & AI (Sprint 3)
- Layout: `supabase/functions/<name>/index.ts` + `deno.json` (pinned npm imports — keep versions in sync with package.json). Shared code in `supabase/functions/_shared/`.
- `_shared/research/report.ts` is imported by BOTH the function and the app (`@shared/...` alias) — bare `zod` imports only, no Deno/browser APIs.
- AI goes through `_shared/ai/gateway.ts` (`AiProvider`): `AnthropicProvider` (Claude, `client.beta.messages.parse` + `betaZodOutputFormat`, server-side refusal fallback on Sonnet) or `FakeProvider` (`AI_PROVIDER=fake`). Model/effort/max_tokens/timeouts/prices live in `_shared/ai/models.ts`.
- Secrets: `supabase/functions/.env` locally (gitignored, see `.env.example`), `supabase secrets set` in production. Never in `VITE_*`.
- Job lifecycle is SQL (`research_create_job` → `research_start_job` → `research_complete_job` | `research_fail_job`, plus `research_fail_stale_jobs`), so credits/report/job always change atomically. Never update `ai_jobs` or credits directly from TS.
- Error responses: `{ error: { code, message } }` with user-safe messages (`_shared/http.ts`).
- Changing the prompt ⇒ new file `prompt.vN.ts` + bump `PROMPT_VERSION`; never edit a shipped prompt version in place.

## Billing (Sprint 5)
- See `docs/BILLING.md`. Adapters in `supabase/functions/_shared/billing/` (`dev` local-only, `paddle` sandbox/live); functions `create-checkout`, `payment-webhook` (`verify_jwt=false`), `billing-portal`.
- Subscription state changes only via SQL `billing_apply_event()`; credits per cycle only via `credit_grant_for_user()` (webhook + hourly pg_cron).
- Client: `useSubscription`, `useCheckout`, `useBillingPortal` — `src/core/subscription/useSubscription.ts`.

## Funnel (Sprint 6)
- Landing `src/pages/LandingPage.tsx` + `src/pages/landing/` ("Signal Lab" design, D-47: scan console `FreeTool.tsx`, `Instruments.tsx` gauge/criteria bars, `SampleReport.tsx`, Turnstile, `freeToolApi.ts`, tokens in `landing.css`); `/claim` saves the anonymous report after the magic link. No fabricated testimonials or stats.
- Functions `free-tool` (anonymous, synchronous, Turnstile + IP/day + daily cap), `free-tool-lead`, `claim-report`, `send-welcome`; shared code `_shared/funnel/`, `_shared/email/`, `_shared/research/generate.ts` (one AI research run, also used by research-generate).
- Emails via `EmailProvider` (`EMAIL_PROVIDER` = resend | mailpit | console); templates in `_shared/email/templates.ts`. Brand name lives in `_shared/brand.ts`.
- Upgrade nudges: `<UpgradePrompt reason>` from `src/core/subscription/UpgradePrompt.tsx`.

## Launch (Sprint 8)
- Go-live steps and owners: `docs/LAUNCH.md`. Production Supabase deploy = manual workflow `.github/workflows/deploy-supabase.yml`; frontend = Cloudflare Pages.
- Legal drafts: `src/strings/legal.ts` (`LEGAL_DRAFT` flag) → `/terms`, `/privacy`, `/refunds`. Operator/support placeholders live in `_shared/brand.ts`.
- `VITE_SITE_URL` drives robots.txt/sitemap.xml at build (unset ⇒ noindex). OG image: `node scripts/make-og-image.mjs`.
- PostHog is cookieless (`persistence: 'memory'`). Beta feedback: `<FeedbackButton>` → `submit_feedback()`.

## Non-negotiable rules
1. **Secrets never reach the browser.** Only `VITE_*` public values in frontend. AI, Paddle, Resend keys live in Edge Function secrets.
2. **No AI calls from the browser.** All AI goes through the AI Gateway Edge Function.
3. **RLS on every table.** New table ⇒ enable RLS + policies + pgTAP test in the same migration PR. Client roles get read-only grants by default; any client write must be an explicit grant and is checked by `supabase/tests/database/security.test.sql` (see `docs/SECURITY.md`).
4. **Clients never write billing/credit state.** `subscriptions`, `credit_*`, `payment_events`, `ai_jobs`, `research_reports` are written only by Edge Functions with the service role.
5. **Credits change only via `public.credit_apply()` / `credit_reset_period()`** with a unique `idempotency_key` (e.g. `job:<id>`, `job:<id>:refund`, `period:<user>:<plan>:<cycle start>`). Flow: reserve on job create → keep on success → refund on failure. Never negative.
6. **Webhooks are idempotent**: insert into `payment_events (provider, event_id)` first; skip duplicates. Verify signatures.
7. **Payment provider behind `PaymentAdapter`** — no Paddle-specific code outside `supabase/functions/_shared/billing/paddle.ts` (server) and `src/core/subscription/providers/paddle` (client).
8. **Validate all input** with Zod at the Edge Function boundary; validate AI JSON output against a Zod schema before saving.
9. **Never delete billing history**; cancellations keep access until `current_period_end`.
10. Private files use signed URLs, never public buckets.
11. No Etsy scraping. No auto-posting listings. No Etsy API work until approved commercial access exists.

## AI rules
- Provider abstraction in the gateway; model chosen per task (`research.lite` → Haiku, `research.deep` → Sonnet).
- Prompts are versioned files (e.g. `supabase/functions/_shared/prompts/research.v1.ts`); store `prompt_version` + `model` on every report.
- Log every call to `ai_usage_logs` (tokens, cost_usd, latency).
- Every report field carries provenance: `verified | estimated | AI_generated | unavailable`. **Never fabricate search volume, sales or revenue numbers.**
- Opportunity Score = weighted model (`src/modules/research/schema.ts`), always shown with its explanation and the disclaimer — never as a probability of sales.
- Warn on trademarked/copyrighted terms (Disney, Pokémon, sports teams…). Remind sellers about Etsy AI-disclosure and human review.
- Long jobs: create `ai_jobs` row → return `job_id` → process with `EdgeRuntime.waitUntil` → client watches via Realtime (polling fallback). UI shows queued / processing / completed / failed.

## Release scope
- **R1.0 (MVP)**: Auth (email+password, magic link, email verification) · workspace · module registry + waitlist · App 01 reports (lite/deep), history, saved ideas · credit ledger · pricing (Free, Research $9.99/mo or $79/yr, Founding $29/mo) · Paddle checkout + webhook · anonymous Free Tool (partial result → email gate, Turnstile + IP limit) · lead capture · welcome email · PostHog funnel events · Sentry.
- **R1.1**: PDF export, idea comparison, behavioral email sequences, rule-based upsell, minimal admin (users, AI cost, credit adjust), Google OAuth, extra research data sources.
- **Later**: affiliate, multi-workspace/teams, Apps 02–06, A/B testing.
- Do not build R1.1/later items unless the user asks.

## Workflow
- Work sprint by sprint per `docs/ROADMAP.md`. Plan before coding anything spanning >3 files.
- Schema change ⇒ new migration + update `docs/DATABASE.md` + pgTAP test.
- New decision or scope change ⇒ append to `docs/DECISIONS.md`.

## Before completing a task
- `npm run build` and `npm test` pass; `npm run test:db` passes if SQL changed.
- RLS checked for any new/changed table.
- UI checked at mobile width.
- Docs updated.
- Report changed files and remaining issues (in Vietnamese).
