# Software Requirements Specification — R1.0

| Field | Value |
|---|---|
| Version | 1.0 (2026-11-29) |
| Architecture | Modular Monolith, Web SaaS |
| First release | Core + App 01 |
| Language / currency | English / USD |

Priority: **M** = Must (R1.0), **S** = Should (R1.1), **L** = Later.

## FR-001 Authentication
| ID | Requirement | P |
|---|---|---|
| AUTH-001 | Sign up with email/password | M |
| AUTH-002 | Sign in | M |
| AUTH-003 | Magic link sign-in | M |
| AUTH-004 | Email verification required | M |
| AUTH-005 | Password reset | M |
| AUTH-006 | Profile management (name, avatar) | M |
| AUTH-007 | Google OAuth | S |

## FR-002 Workspace
Default workspace on sign-up (M) · rename (M) · projects & research history (M) · saved ideas (M) · multiple workspaces/teams (L).

## FR-003 Subscription & Billing
Pricing page (M) · checkout session (M) · webhook-confirmed activation (M) · upgrade/downgrade with provider proration (M) · cancel at period end (M) · renewal + credit reset (M) · failed payment → `past_due` (M) · refund handling (M) · entitlement check before every paid action (M) · customer portal link (M).

## FR-004 Credits
Per-cycle allowance, no rollover (M) · reserve on job create, refund on failure (M) · full ledger history (M) · never negative (M) · idempotent on retries (M) · admin adjustment (S).

## FR-005 App 01 — Opportunity Finder
| ID | Requirement | P |
|---|---|---|
| RES-001 | Keyword input | M |
| RES-002 | Niche/category select | M |
| RES-003 | AI product ideas | M |
| RES-004 | Target audience analysis | M |
| RES-005 | Competition analysis (from pasted data / AI estimate, labeled) | M |
| RES-006 | Keyword clusters | M |
| RES-007 | Explained opportunity score | M |
| RES-008 | Save report | M |
| RES-009 | Export PDF | S |
| RES-010 | Send idea to App 02 (waitlist until App 02 exists) | M |
| RES-011 | Compare ideas | S |
| RES-012 | Research history | M |
| RES-013 | Paste/upload own data (CSV, competitor listings) | M |
| RES-014 | Lite (Haiku, 1 credit) and Deep (Sonnet, 3 credits, paid only) | M |
| RES-015 | Trademark/copyright warning on input | M |

Report structure: Overview · Target Audience · Pain Points · Product Ideas · Keyword Suggestions · Competitor Landscape · Differentiation · Creation Difficulty · Estimated Production Cost · Validation Checklist · Recommended Next Action. Each field has provenance.

Score weights: search demand evidence 25% · competition 20% · differentiation 20% · feasibility 15% · keyword relevance 10% · audience clarity 10%. Internal model, not Etsy data.

## FR-006 Free Tool (funnel)
Anonymous Lite run (M) · Turnstile + 1 run/IP/day (M) · partial result (2 ideas) (M) · email gate → magic link → report claimed into new workspace (M) · lead stored (M).
Implemented Sprint 6: synchronous run (~20 s) with a global daily cap; IPs stored only as salted hashes; trademark/policy risks are never gated; welcome email sent once on the first verified visit (`send-welcome`); upgrade prompts on low Free balance, locked Deep and insufficient credits.

## FR-007 Module registry & waitlist
Sidebar always lists 6 apps (M) · planned apps show preview + waitlist, never fake functionality (M).

## FR-008 Recommendations (basic)
Record business events (M) · rule-based next-app suggestion (S) · never re-offer owned plan (S) · user can dismiss (S).

## FR-009 Admin
View users, subscriptions, AI usage/cost (S) · adjust credits (S) · retry failed jobs (S). R1.0: use Supabase Studio.

## FR-010+ Apps 02–06
See BUSINESS_PLAN §1 and the ChatGPT spec; specified in detail before each module's sprint.

## Non-functional
| ID | Requirement |
|---|---|
| NFR-001 | Responsive: desktop, tablet, mobile |
| NFR-002 | RLS on all customer data; secrets only server-side |
| NFR-003 | P95 < 1 s for normal (non-AI) requests |
| NFR-004 | AI jobs async with visible status |
| NFR-005 | 99.5% availability target |
| NFR-006 | New module without Core changes |
| NFR-007 | Data isolation per user/workspace |
| NFR-008 | Audit trail for billing and credits |
| NFR-009 | Backups (Supabase Pro PITR/daily) before launch |
| NFR-010 | Error tracking (Sentry) + AI usage monitoring |

## Roles
Visitor · Free user · Subscriber · Founding/All-in-One · Admin (`profiles.is_admin`) · (later) Affiliate.

## Acceptance criteria — R1.0
1. Sign up, verify, sign in work. 2. Keyword → report with consistent structure. 3. Provenance distinguishes data vs AI inference. 4. History saved and reopenable. 5. Credits debited exactly once; refunded on failure. 6. Paid features blocked without entitlement. 7. Webhooks idempotent. 8. AI usage visible to admin (Studio/SQL). 9. Free quota enforced. 10. Idea can be handed to App 02 workflow (waitlist now).
