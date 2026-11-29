import { z } from 'zod'

// Every AI-produced field carries its provenance (D-19). Never present estimates as verified data.
export const Provenance = z.enum(['verified', 'estimated', 'AI_generated', 'unavailable'])

export const ScoreWeights = {
  search_demand_evidence: 0.25,
  competition: 0.2,
  product_differentiation: 0.2,
  production_feasibility: 0.15,
  keyword_relevance: 0.1,
  audience_clarity: 0.1,
} as const

export type ScoreCriterion = keyof typeof ScoreWeights

/** Weighted 0–100 opportunity score. Inputs are 0–100 per criterion. */
export function opportunityScore(scores: Record<ScoreCriterion, number>): number {
  let total = 0
  for (const key of Object.keys(ScoreWeights) as ScoreCriterion[]) {
    const v = Math.min(100, Math.max(0, scores[key]))
    total += v * ScoreWeights[key]
  }
  return Math.round(total * 100) / 100
}
