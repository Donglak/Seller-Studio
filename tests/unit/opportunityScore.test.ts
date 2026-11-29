import { describe, expect, it } from 'vitest'
import { opportunityScore, ScoreWeights } from '../../src/modules/research/schema'

describe('opportunityScore', () => {
  it('weights sum to 1', () => {
    const sum = Object.values(ScoreWeights).reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(1)
  })

  it('returns 100 when all criteria are 100 and clamps out-of-range input', () => {
    const all = (v: number) => ({
      search_demand_evidence: v, competition: v, product_differentiation: v,
      production_feasibility: v, keyword_relevance: v, audience_clarity: v,
    })
    expect(opportunityScore(all(100))).toBe(100)
    expect(opportunityScore(all(150))).toBe(100)
    expect(opportunityScore(all(-5))).toBe(0)
  })
})
