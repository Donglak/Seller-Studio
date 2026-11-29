# Roadmap â€” R1.0 in ~60 days (8 sprints)

Targets, not commitments. Each sprint ends with `npm run build`, `npm test`, `npm run test:db` green.

| Sprint | Days | Scope | Done when |
|---|---|---|---|
| 1 Foundation | 1â€“7 | âœ… Repo, Vite/React/TS/Tailwind, router + layout shell, module registry, Supabase init, core migration (schema, RLS, credit ledger, reference data), pgTAP + Vitest. â˜ GitHub private repo + CI workflow, â˜ shadcn/ui init, â˜ Auth pages (sign up/in, magic link, verify, reset), â˜ route guard. | User can sign up locally and land on the dashboard with 3 credits. |
| 2 Shared Core | 8â€“14 | Workspace/project hooks (TanStack Query), entitlements hook (`user_modules`), credits widget + history, waitlist for planned modules, `user_events` tracking helper, PostHog + Sentry wiring. | Dashboard shows real credits, waitlist join works, events recorded. |
| 3 Research Engine | 15â€“21 | `research-generate` Edge Function: Zod input, credit reserve, `ai_jobs`, AI gateway (Haiku/Sonnet), prompt v1, JSON validation, `ResearchDataSource` (AI + pasted data), save report + ideas, refund on failure, usage logging. | Lite & deep reports generate end-to-end; failure refunds credits. |
| 4 Research UI | 22â€“28 | Research form, Realtime job status, result tabs (Overview, Ideas, Keywords, Competition, Validation), provenance badges, score explanation, save idea, history, "Create product" CTA (â†’ waitlist). | A seller can run, read, reopen and save reports on mobile and desktop. |
| 5 Billing | 29â€“35 | `PaymentAdapter` + Paddle sandbox, pricing page, `create-checkout`, `payment-webhook` (signature, idempotency), subscription lifecycle, period credit reset, billing page / customer portal. | Sandbox purchase â†’ entitlement + credits; duplicate webhooks ignored. |
| 6 Funnel | 36â€“42 | Landing page, anonymous Free Tool (Turnstile, IP limit, partial result), email gate â†’ magic link â†’ report claimed, leads, Resend welcome email, upgrade prompts. | Visitor â†’ lead â†’ free user â†’ paid flow works in sandbox. |
| 7 Testing | 43â€“49 | pgTAP for every table, webhook/credit edge cases, Playwright smokes, AI cost measurement â†’ tune credit prices (D-13), security review. | All suites green; cost per report known. |
| 8 Launch | 50â€“60 | Final brand + domain (D-11), Supabase Pro, Cloudflare Pages prod, Paddle live, beta with 20â€“30 sellers, fixes. | Paying beta users. |

## After R1.0
R1.1 (see CLAUDE.md) â†’ App 02 + 03 â†’ App 04 â†’ App 05 + 06 â†’ affiliate.
