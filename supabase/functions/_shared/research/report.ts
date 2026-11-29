// Shared between the Edge Function (Deno) and the React app (Vite).
// Only bare `zod` imports here — no Deno or browser APIs.
import { z } from 'zod'

export const PROMPT_VERSION = 'research.v2'

export const CREDIT_COST = { lite: 1, deep: 3 } as const
export type Depth = keyof typeof CREDIT_COST

export const CATEGORIES = [
  'Kids Education',
  'Planners & Organizers',
  'Wall Art & Prints',
  'Templates & Business',
  'Stickers & Clipart',
  'Wedding & Events',
  'Other',
] as const

export const MARKETS = ['US', 'UK', 'CA', 'AU'] as const

/** Request body of POST research-generate. */
export const ResearchInput = z.object({
  workspace_id: z.uuid(),
  keyword: z.string().trim().min(2).max(80),
  category: z.enum(CATEGORIES).default('Other'),
  target_market: z.enum(MARKETS).default('US'),
  target_audience: z.string().trim().max(200).default(''),
  depth: z.enum(['lite', 'deep']).default('lite'),
  pasted_data: z.string().max(20_000).default(''),
})
export type ResearchInput = z.infer<typeof ResearchInput>

// ---------------------------------------------------------------------------
// AI output schema (structured outputs). Keep it plain: no numeric bounds or
// optional fields — constraints are enforced after parsing.
// ---------------------------------------------------------------------------
export const Provenance = z.enum(['verified', 'estimated', 'AI_generated', 'unavailable'])
export type Provenance = z.infer<typeof Provenance>

const Criterion = z.object({ score: z.number(), rationale: z.string(), provenance: Provenance })

export const ReportAi = z.object({
  market_overview: z.object({ summary: z.string(), demand_signals: z.array(z.string()), provenance: Provenance }),
  target_audience: z.object({
    segments: z.array(z.object({ name: z.string(), description: z.string() })),
    provenance: Provenance,
  }),
  customer_pain_points: z.array(z.string()),
  product_ideas: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      format: z.string(),
      target_buyer: z.string(),
      differentiation: z.string(),
      difficulty: z.enum(['easy', 'medium', 'hard']),
      estimated_production_hours: z.number(),
      primary_keyword: z.string(),
      keywords: z.array(z.string()),
    }),
  ),
  keyword_clusters: z.array(
    z.object({
      theme: z.string(),
      keywords: z.array(z.string()),
      intent: z.enum(['informational', 'commercial', 'gift', 'seasonal']),
      provenance: Provenance,
    }),
  ),
  competitor_analysis: z.object({
    summary: z.string(),
    saturation: z.enum(['low', 'medium', 'high', 'unknown']),
    provenance: Provenance,
  }),
  differentiation: z.array(z.string()),
  score_criteria: z.object({
    search_demand_evidence: Criterion,
    competition: Criterion,
    product_differentiation: Criterion,
    production_feasibility: Criterion,
    keyword_relevance: Criterion,
    audience_clarity: Criterion,
  }),
  validation_checklist: z.array(z.string()),
  recommended_next_steps: z.array(z.string()),
  risks: z.array(z.object({ type: z.enum(['trademark', 'copyright', 'policy', 'market']), note: z.string() })),
})
export type ReportAi = z.infer<typeof ReportAi>

// ---------------------------------------------------------------------------
// Opportunity score (internal model, never a probability of sales).
// ---------------------------------------------------------------------------
export const ScoreWeights = {
  search_demand_evidence: 0.25,
  competition: 0.2,
  product_differentiation: 0.2,
  production_feasibility: 0.15,
  keyword_relevance: 0.1,
  audience_clarity: 0.1,
} as const
export type ScoreCriterion = keyof typeof ScoreWeights

export const clampScore = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 0)

/** Weighted 0–100 opportunity score. Inputs are 0–100 per criterion (clamped). */
export function opportunityScore(scores: Record<ScoreCriterion, number>): number {
  let total = 0
  for (const key of Object.keys(ScoreWeights) as ScoreCriterion[]) {
    total += clampScore(scores[key]) * ScoreWeights[key]
  }
  return Math.round(total * 100) / 100
}

/** Stored report = AI output (normalized) + server metadata. */
export interface StoredReport extends ReportAi {
  meta: {
    keyword: string
    category: string
    target_market: string
    depth: Depth
    score: number
    warnings: string[]
    data_sources: string[]
    prompt_version: string
    model: string
    generated_at: string
  }
}

/** Clamp scores, de-duplicate keywords, cap list sizes. Pure and deterministic. */
export function normalizeReport(ai: ReportAi, maxIdeas: number): ReportAi {
  const uniq = (xs: string[], cap: number) =>
    [...new Set(xs.map((x) => x.trim()).filter(Boolean))].slice(0, cap)
  const crit = ai.score_criteria
  const fix = (c: ReportAi['score_criteria'][ScoreCriterion]) => ({ ...c, score: clampScore(c.score) })
  return {
    ...ai,
    product_ideas: ai.product_ideas.slice(0, maxIdeas).map((i) => ({
      ...i,
      estimated_production_hours: Math.max(0, Math.round(i.estimated_production_hours * 10) / 10),
      keywords: uniq(i.keywords, 13), // Etsy allows 13 tags
    })),
    keyword_clusters: ai.keyword_clusters.slice(0, 8).map((k) => ({ ...k, keywords: uniq(k.keywords, 15) })),
    score_criteria: {
      search_demand_evidence: fix(crit.search_demand_evidence),
      competition: fix(crit.competition),
      product_differentiation: fix(crit.product_differentiation),
      production_feasibility: fix(crit.production_feasibility),
      keyword_relevance: fix(crit.keyword_relevance),
      audience_clarity: fix(crit.audience_clarity),
    },
  }
}

export function scoreFromCriteria(c: ReportAi['score_criteria']): number {
  return opportunityScore({
    search_demand_evidence: c.search_demand_evidence.score,
    competition: c.competition.score,
    product_differentiation: c.product_differentiation.score,
    production_feasibility: c.production_feasibility.score,
    keyword_relevance: c.keyword_relevance.score,
    audience_clarity: c.audience_clarity.score,
  })
}
