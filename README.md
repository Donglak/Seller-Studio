# Etsy Seller OS (public name: Seller Studio — placeholder)

AI-powered suite of six connected apps for Etsy digital-product sellers. R1.0 ships App 01 — Opportunity Finder.

## Quick start
```bash
npm install
cp .env.example .env.local        # fill VITE_SUPABASE_ANON_KEY from `supabase status`
supabase start                    # requires Docker
npm run dev
```
Tests: `npm test` (unit) · `npm run test:db` (pgTAP).

Docs: see `CLAUDE.md` and `docs/` (start with `docs/DECISIONS.md` and `docs/ROADMAP.md`).
