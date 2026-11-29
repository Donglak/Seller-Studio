# AI Pipeline — App 01

```
input (Zod) → entitlement + rate limit → credit reserve (job:<id>) → ai_jobs queued
 → [waitUntil] processing → ResearchDataSource.collect() → data quality check
 → LLM (Haiku lite | Sonnet deep, prompt research.vN) → JSON → Zod validate (1 repair retry)
 → compute opportunityScore (server, same weights as src/modules/research/schema.ts)
 → save research_reports + product_ideas → ai_usage_logs → job completed
 on error → job failed + credit refund (job:<id>:refund)
```

## Gateway requirements
Provider abstraction · per-task model config · prompt versioning (stored on report) · JSON schema validation · token + cost logging · retry with backoff on 429/5xx · timeout · per-user rate limit · (later) fallback provider.

## Prompt v1 principles (system)
Role: Etsy digital-product market research analyst.
1. Never fabricate search volume, sales or revenue data. 2. Mark every field `verified | estimated | AI_generated | unavailable` (`verified` only when backed by supplied data). 3. Never claim an idea guarantees sales. 4. Identify target customers and pain points. 5. Suggest concrete differentiation. 6. Actionable ideas. 7. Explain each score criterion (0–100). 8. Flag trademark/copyright risks. 9. Return only valid JSON matching the schema.

Output keys: `market_overview, target_audience, customer_pain_points[], product_ideas[], keyword_clusters[], competitor_analysis, differentiation[], score_criteria{}, validation_checklist[], recommended_next_steps[], risks[]`.

## Cost control
Free/anonymous = Haiku only, short output cap. Deep = Sonnet, paid only. Measure real cost per report in Sprint 7 and tune D-13.
