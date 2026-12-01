// Free Tool (D-14) contracts + the partial preview shown before the email gate.
// Shared by the Edge Functions and the React app (`@shared/...`): bare zod only.
import { z } from 'zod'
import { CATEGORIES, clampScore, MARKETS, ScoreWeights, type Provenance, type ScoreCriterion, type StoredReport } from '../research/report.ts'

/** Ideas shown in full before the email gate; the others show their title only (the hook, D-38). */
export const PREVIEW_IDEAS = 1

export const FreeToolInput = z.object({
  keyword: z.string({ error: 'Enter a keyword (at least 2 characters).' }).trim().min(2, 'Enter a keyword (at least 2 characters).').max(80),
  category: z.enum(CATEGORIES).default('Other'),
  target_market: z.enum(MARKETS).default('US'),
  turnstile_token: z.string({ error: 'Please complete the verification.' }).min(1, 'Please complete the verification.').max(4096),
}).strict()
export type FreeToolInput = z.infer<typeof FreeToolInput>

export const ClaimToken = z.string().regex(/^[A-Za-z0-9_-]{32,64}$/, 'Invalid link.')

export const LeadInput = z.object({
  claim_token: ClaimToken,
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
}).strict()

export const ClaimInput = z.object({ claim_token: ClaimToken }).strict()

export interface FreeToolPreview {
  keyword: string
  category: string
  target_market: string
  score: number
  summary: string
  saturation: string
  /** Score breakdown (scores + weights only; the written rationale stays in the full report). */
  criteria: { key: ScoreCriterion; score: number; weight: number; provenance: Provenance }[]
  ideas: { title: string; description: string; format: string; difficulty: string; primary_keyword: string }[]
  /** Titles of the ideas behind the email gate — no description, keywords or format. */
  locked_titles: string[]
  hidden: { ideas: number; keywords: number; clusters: number; checklist: number }
  warnings: string[]
  risks: { type: string; note: string }[]
}

/** What an anonymous visitor may see: summary + first ideas; the rest is counted, not sent. */
export function buildPreview(report: StoredReport): FreeToolPreview {
  const keywords = new Set(report.product_ideas.flatMap((i) => i.keywords).concat(report.keyword_clusters.flatMap((c) => c.keywords)))
  return {
    keyword: report.meta.keyword,
    category: report.meta.category,
    target_market: report.meta.target_market,
    score: report.meta.score,
    summary: report.market_overview.summary,
    saturation: report.competitor_analysis.saturation,
    criteria: (Object.keys(ScoreWeights) as ScoreCriterion[]).map((key) => ({
      key,
      score: clampScore(report.score_criteria[key].score),
      weight: ScoreWeights[key],
      provenance: report.score_criteria[key].provenance,
    })),
    ideas: report.product_ideas.slice(0, PREVIEW_IDEAS).map((i) => ({
      title: i.title, description: i.description, format: i.format, difficulty: i.difficulty, primary_keyword: i.primary_keyword,
    })),
    locked_titles: report.product_ideas.slice(PREVIEW_IDEAS).map((i) => i.title),
    hidden: {
      ideas: Math.max(0, report.product_ideas.length - PREVIEW_IDEAS),
      keywords: keywords.size,
      clusters: report.keyword_clusters.length,
      checklist: report.validation_checklist.length,
    },
    warnings: report.meta.warnings,
    // Trademark/copyright/policy risks are always shown (compliance, D-19), never gated.
    risks: report.risks.filter((r) => r.type !== 'market'),
  }
}

export interface FreeToolResponse {
  claim_token: string
  preview: FreeToolPreview
}

/** Client IP from proxy headers (first hop). */
export function clientIp(headers: Headers): string {
  return headers.get('cf-connecting-ip')
    ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? headers.get('x-real-ip')
    ?? 'unknown'
}
