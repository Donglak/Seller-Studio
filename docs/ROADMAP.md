# Roadmap — R1.0 in ~60 days (8 sprints)

Targets, not commitments. Each sprint ends with `npm run build`, `npm test`, `npm run test:db` green.

| Sprint | Days | Scope | Done when |
|---|---|---|---|
| 1 Foundation ✅ | 1–7 | Repo, Vite/React/TS/Tailwind, router + layout shell, module registry, Supabase init, core migration (schema, RLS, credit ledger, reference data), pgTAP + Vitest, GitHub repo + CI, shadcn/ui, auth pages (sign up, sign in with password or magic link, email verification, forgot/reset password), route guards, credit balance on dashboard. | ✅ Verified 2026-11-29: sign up → verify email → dashboard shows 3 credits. |
| 2 Shared Core ✅ | 8–14 | Workspace/project hooks (TanStack Query), entitlements (`my_modules()` + `RequireModule`), credits page + history, waitlist (`join_waitlist()`), `track()` helper → PostHog + `user_events`, PostHog + Sentry (lazy, optional by env), mobile nav, settings (profile + workspace rename), read-only pricing, generated DB types, route code-splitting, stale-session guard. | ✅ Verified 2026-11-30: credits + history, waitlist persists, events recorded, settings saved, mobile nav at 390px. |
| 3 Research Engine ✅ | 15–21 | `research-generate` Edge Function: Zod input, credit reserve, `ai_jobs`, AI gateway (Haiku/Sonnet), prompt v1, JSON validation, `ResearchDataSource` (AI + pasted data), save report + ideas, refund on failure, usage logging. | Lite & deep reports generate end-to-end; failure refunds credits. |
| 4 Research UI ✅ | 22–28 | Research form, Realtime job status, result tabs (Overview, Ideas, Keywords, Competition, Validation), provenance badges + legend, score breakdown, save idea, saved ideas on dashboard, progress-aware next step, copy Etsy tags (≤13 × ≤20 chars), "Create product" CTA (→ App 02 waitlist), validation checklist, prompt v2, stable idea order. | ✅ Verified 2026-11-30 on real Lite + Deep reports: all 5 tabs, save/unsave, create-product → waitlist, tag copy, mobile 390px without horizontal overflow. |
| 5 Billing ✅ | 29–35 | `PaymentAdapter` + `dev` provider + Paddle Sandbox adapter (D-27), pricing page, `create-checkout`, `payment-webhook` (signature, idempotency), subscription lifecycle, period credit reset, billing page. | ✅ Verified 2026-12-01: dev provider (buy, renew, cancel, past_due, end, replay ⇒ duplicate) and Paddle Sandbox end-to-end (overlay checkout with test card → webhook via tunnel → active + 60 credits; portal cancel ⇒ cancel_at_period_end; Founding Member → 150 credits). |
| 6 Funnel | 36–42 | Landing page, anonymous Free Tool (Turnstile, IP limit, partial result), email gate → magic link → report claimed, leads, Resend welcome email, upgrade prompts. | Visitor → lead → free user → paid flow works locally. |
| 7 Testing | 43–49 | pgTAP for every table, webhook/credit edge cases, Playwright smokes, AI cost measurement → tune credit prices (D-13), security review. | All suites green; cost per report known. |
| 8 Launch | 50–60 | Final brand + domain (D-11), Paddle integration + live (D-23), Supabase Pro, Cloudflare Pages prod, beta with 20–30 sellers, fixes. | Paying beta users. |

\* Sprint 3 verified end-to-end with the fake provider (2026-11-30): auth/validation/entitlement errors, credit reserve → report saved, failure → refund, trademark warning, Realtime status in the UI. Real Claude runs 2026-11-30: Lite (Haiku 5.5) 17 s / $0.0015, Deep (Sonnet 5.5) 47 s / $0.062 (see DECISIONS.md). Sprint 3 also shipped a basic report page; Sprint 4 turns it into the tabbed UI.

## After R1.0
R1.1 (see CLAUDE.md) → App 02 + 03 → App 04 → App 05 + 06 → affiliate.
