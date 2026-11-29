import type { AiTask } from '../ai/models.ts'
import type { ReportAi } from './report.ts'

/** Deterministic fake report for AI_PROVIDER=fake. Keyword "fail-test" simulates a provider error. */
export function fakeResearchReport(task: AiTask, userPrompt: string): ReportAi | Error {
  const keyword = /Keyword: (.+)/.exec(userPrompt)?.[1]?.trim() ?? 'digital product'
  if (keyword.includes('fail-test')) return new Error('simulated provider failure')
  const n = task === 'research.deep' ? 6 : 3
  const crit = (score: number, rationale: string) => ({ score, rationale, provenance: 'estimated' as const })
  return {
    market_overview: {
      summary: `[FAKE] Demand for "${keyword}" printables appears steady among parents and teachers.`,
      demand_signals: ['Seasonal peaks before school holidays', 'Many low-effort listings suggest room for quality'],
      provenance: 'estimated',
    },
    target_audience: {
      segments: [
        { name: 'Homeschooling parents', description: 'Want ready-to-print, age-appropriate activities.' },
        { name: 'Teachers', description: 'Need classroom sets they can print in bulk.' },
      ],
      provenance: 'estimated',
    },
    customer_pain_points: ['Generic designs', 'Wrong difficulty for the age', 'No answer keys'],
    product_ideas: Array.from({ length: n }, (_, i) => ({
      title: `[FAKE] ${keyword} idea ${i + 1}`,
      description: 'A themed printable bundle with answer keys.',
      format: 'PDF, US Letter + A4',
      target_buyer: 'Parents of kids aged 6–8',
      differentiation: 'Leveled difficulty and a progress tracker page.',
      difficulty: 'medium' as const,
      estimated_production_hours: 6 + i,
      primary_keyword: `${keyword} printable`,
      keywords: [`${keyword} printable`, `${keyword} for kids`, 'printable activity pack'],
    })),
    keyword_clusters: [
      { theme: 'Core', keywords: [`${keyword}`, `${keyword} printable`], intent: 'commercial', provenance: 'estimated' },
      { theme: 'Gift', keywords: [`${keyword} gift`], intent: 'gift', provenance: 'AI_generated' },
    ],
    competitor_analysis: { summary: 'No seller data supplied.', saturation: 'unknown', provenance: 'unavailable' },
    differentiation: ['Answer keys', 'Leveled difficulty'],
    score_criteria: {
      search_demand_evidence: crit(60, 'Steady seasonal interest (estimated).'),
      competition: crit(45, 'Many listings exist (estimated).'),
      product_differentiation: crit(70, 'Clear angles available.'),
      production_feasibility: crit(80, 'Simple to produce.'),
      keyword_relevance: crit(75, 'Keywords match buyer intent.'),
      audience_clarity: crit(70, 'Audience is well defined.'),
    },
    validation_checklist: ['Search the keyword on Etsy and review the top 20 listings'],
    recommended_next_steps: ['Pick one idea and create a 10-page sample'],
    risks: [],
  }
}
