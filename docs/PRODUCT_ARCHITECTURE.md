# Product Architecture

## Layers
1. **Shared Core Platform** (`src/core`, shared Edge Functions): Auth, Profile, Workspace, Billing/Subscription, Entitlements, Credits, AI Gateway, File Storage, Notifications, Analytics, Module registry.
2. **Six product modules** (`src/modules/*`): independent UI + business logic + entitlement, all on the Core.
3. **Growth & Revenue Engine**: recommendations, cross-sell/upsell rules, email automation, (later) affiliate, subscription analytics.

```
Browser (React SPA on Cloudflare Pages)
  │  supabase-js (anon key, RLS)          │  fetch (JWT)
  ▼                                       ▼
Supabase Postgres + RLS + Realtime   Supabase Edge Functions
  ▲                                    ├─ research-generate  → AI Gateway → Claude (Haiku/Sonnet)
  │ service role                       ├─ create-checkout    → PaymentAdapter → Paddle
  └────────────────────────────────────├─ payment-webhook    ← Paddle
                                       ├─ free-tool          (anonymous, Turnstile)
                                       └─ send-email         → Resend
```

## Cross-module data flow
`projects` + `product_ideas` are the hand-off objects. App 01 "Create this product" creates/links a project for App 02 — modules never import each other.

## Routes
`/` landing · `/pricing` · `/login` · `/register` · `/dashboard` · `/apps/research` · `/apps/:slug` (coming soon) · `/workspace/:id` · `/billing` · `/credits` · `/settings`

## Key interfaces (to build)
- `PaymentAdapter`: `createCheckout(planCode, user)`, `verifyWebhook(req)`, `parseEvent(payload) → NormalizedEvent`, `portalUrl(customerId)`.
- `AiProvider`: `complete({ model, system, messages, jsonSchema }) → { json, usage }`.
- `ResearchDataSource`: `collect(input) → { signals[], provenance }` — R1.0: `AiOnlySource`, `UserPastedSource`.

## Tech choices
See CLAUDE.md "Stack". Payment provider and AI provider are swappable behind adapters.
