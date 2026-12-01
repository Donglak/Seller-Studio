# Launch checklist (Sprint 8)

Owner = who does it. "You" = project owner (accounts, money, legal, keys). "Claude" = code/config once inputs exist.
Never paste secret keys into chat or commit them — put them in the dashboards / `supabase secrets set` / GitHub secrets.

## 0. Prerequisites (you)
- [ ] **Brand + domain** chosen and checked for trademarks (D-11). No "Etsy" in name/domain.
- [ ] **Paddle account verified** (D-20): business details, identity, payout method. Paddle reviews the website: it needs the domain live with pricing, Terms, Privacy and Refund pages (already built — `/pricing`, `/terms`, `/privacy`, `/refunds`).
- [ ] **Legal review** of `src/strings/legal.ts` by a qualified lawyer (refund rules, governing law, operator details). Then set `LEGAL_DRAFT = false`.

## 1. Brand switch (Claude, after 0)
- [ ] `supabase/functions/_shared/brand.ts`: `name`, `legalName`, `legalCountry`, `supportEmail`.
- [ ] `index.html` title/description/OG; `node scripts/make-og-image.mjs` → `public/og.png`.
- [ ] Search for leftover placeholders: `grep -rn "Seller Studio\|example.com\|\[Operator" src supabase index.html`.

## 2. Supabase production (you create, Claude deploys)
- [ ] Create project (region close to US/UK customers), upgrade to **Pro** (backups, no pausing).
- [ ] Auth → URL configuration: Site URL `https://<domain>`; redirect allowlist `https://<domain>/**`.
- [ ] Auth → providers: email confirmations ON, leaked-password protection ON; Auth → SMTP: Resend (see 4).
- [ ] Database → extensions: `pg_cron` enabled (migrations also create it).
- [ ] GitHub → Settings → Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`; Environments → `production` with you as required reviewer.
- [ ] Function secrets (run locally, values never committed):
  ```bash
  supabase secrets set --project-ref <ref> \
    ANTHROPIC_API_KEY=... PAYMENT_PROVIDER=paddle \
    PADDLE_ENVIRONMENT=production PADDLE_API_KEY=pdl_live_... PADDLE_WEBHOOK_SECRET=pdl_ntfset_... \
    PADDLE_PRICE_IDS='{"research_monthly":"pri_...","research_yearly":"pri_...","founding_monthly":"pri_..."}' \
    TURNSTILE_SECRET_KEY=... FREE_TOOL_IP_SALT=<random 32+ chars> FREE_TOOL_PER_IP=1 FREE_TOOL_DAILY_CAP=300 \
    EMAIL_PROVIDER=resend RESEND_API_KEY=re_... EMAIL_FROM='<Brand> <hello@<domain>>' \
    APP_URL=https://<domain> ALLOWED_ORIGINS=https://<domain>
  ```
  Do **not** set `DEV_WEBHOOK_SECRET` or `AI_PROVIDER=fake` in production.
- [ ] Actions → "Deploy Supabase (production)" → Run workflow → type `deploy`.

## 3. Paddle live (you)
- [ ] Catalog: same 3 prices as sandbox (Research $9.99/mo, $79/yr; Founding $29/mo) → copy live `pri_` ids into `PADDLE_PRICE_IDS`.
- [ ] Developer tools: live API key (permissions: customer read/write, transaction write, customer portal session write), client-side token.
- [ ] Checkout settings: default payment link `https://<domain>/pricing`; approve the domain.
- [ ] Notifications: destination `https://<ref>.supabase.co/functions/v1/payment-webhook`, events `subscription.*` + `transaction.completed` only; secret → `PADDLE_WEBHOOK_SECRET`.
- [ ] Optional: delete unused sandbox destinations (e.g. the old tunnel URL).

## 4. Email (you)
- [ ] Resend: add and verify the domain (SPF/DKIM DNS records); create an API key (sending only).
- [ ] Supabase Auth → SMTP settings: Resend SMTP so sign-in/verification emails come from your domain.

## 5. Cloudflare (you create, Claude checks)
- [ ] Turnstile: widget for `<domain>` → site key (frontend) + secret (function secret above).
- [ ] Pages: connect the GitHub repo; build `npm run build`, output `dist`, `NODE_VERSION=22`.
  Production env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL=https://<domain>`, `VITE_TURNSTILE_SITE_KEY`,
  `VITE_PADDLE_CLIENT_TOKEN` (live), `VITE_PADDLE_ENVIRONMENT=production`, optional `VITE_POSTHOG_KEY`/`VITE_POSTHOG_HOST`, `VITE_SENTRY_DSN`.
  Preview env: leave `VITE_SITE_URL` unset (robots.txt then blocks indexing) and use sandbox keys.
- [ ] Custom domain + DNS. SPA routing works without extra config (no top-level `404.html`).
- [ ] After checking the browser console on staging, switch `public/_headers` CSP from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`.

## 6. Production smoke test (you + Claude)
- [ ] Landing loads, `/robots.txt` and `/sitemap.xml` use the domain, OG preview renders (e.g. a link preview in a chat app).
- [ ] Free Tool run (real Claude) → email gate → email arrives from your domain → claim → report in workspace → welcome email.
- [ ] Sign up with password → verification email → dashboard shows 3 credits.
- [ ] Buy Research with a real card → Billing active, 60 credits → refund yourself from Paddle → subscription canceled event processed.
- [ ] `node scripts/ai-cost-report.mjs 1` with production `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` exported in your shell.

## 7. Beta (20–30 sellers)
- Invite personally (Facebook groups, Pinterest/YouTube contacts). Founding Member plan is the beta offer.
- Feedback arrives via "Send feedback" in the app. Read it in Supabase SQL editor:
  ```sql
  select f.created_at, p.email, f.page, f.message
  from public.feedback f join public.profiles p on p.id = f.user_id
  order by f.created_at desc;
  ```
- Weekly: AI cost report, Paddle dashboard, Sentry errors, PostHog funnel (landing → free tool → email → signup → purchase).

## Rollback
- Frontend: Cloudflare Pages → Deployments → roll back to the previous deployment.
- Functions: re-run the deploy workflow from the previous commit (Actions → choose the commit/branch).
- Database: migrations are forward-only; write a new migration that reverts the change. Pro plan backups/PITR for data recovery.
- Payments incident: `supabase secrets set PAYMENT_PROVIDER=off` stops new checkouts (`create-checkout` returns 503 "Checkout is temporarily unavailable") while webhooks keep processing existing subscriptions. Set it back to `paddle` to resume.
