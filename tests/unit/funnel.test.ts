import { describe, expect, it } from 'vitest'
import { buildPreview, clientIp, FreeToolInput, LeadInput, PREVIEW_IDEAS } from '../../supabase/functions/_shared/funnel/freeTool'
import { verifyTurnstile } from '../../supabase/functions/_shared/funnel/turnstile'
import { welcomeEmail } from '../../supabase/functions/_shared/email/templates'
import { randomToken } from '../../supabase/functions/_shared/crypto'
import { normalizeReport, scoreFromCriteria, type ReportAi, type StoredReport } from '../../supabase/functions/_shared/research/report'
import { fakeResearchReport } from '../../supabase/functions/_shared/research/fixture'

function stored(): StoredReport {
  const r = normalizeReport(fakeResearchReport('research.lite', 'Keyword: toddler busy book') as ReportAi, 5)
  return {
    ...r,
    meta: {
      keyword: 'toddler busy book', category: 'Kids Education', target_market: 'US', depth: 'lite',
      score: scoreFromCriteria(r.score_criteria), warnings: ['w'], data_sources: [], prompt_version: 'research.v2',
      model: 'fake', generated_at: '2026-12-01T00:00:00Z',
    },
  }
}

describe('free tool preview', () => {
  it('shows only the first ideas and counts the rest', () => {
    const s = stored()
    const p = buildPreview(s)
    expect(p.ideas).toHaveLength(Math.min(PREVIEW_IDEAS, s.product_ideas.length))
    expect(p.hidden.ideas).toBe(Math.max(0, s.product_ideas.length - PREVIEW_IDEAS))
    expect(p.hidden.clusters).toBe(s.keyword_clusters.length)
    expect(p.locked_titles).toEqual(s.product_ideas.slice(PREVIEW_IDEAS).map((i) => i.title))
    expect(p.score).toBe(s.meta.score)
    expect(p.criteria.map((c) => c.key)).toEqual(Object.keys(s.score_criteria).sort((a, b) =>
      ['search_demand_evidence', 'competition', 'product_differentiation', 'production_feasibility', 'keyword_relevance', 'audience_clarity'].indexOf(a)
      - ['search_demand_evidence', 'competition', 'product_differentiation', 'production_feasibility', 'keyword_relevance', 'audience_clarity'].indexOf(b)))
    expect(p.criteria.reduce((sum, c) => sum + c.weight, 0)).toBeCloseTo(1)
    // Rationale text stays behind the gate.
    for (const c of Object.values(s.score_criteria)) expect(JSON.stringify(p)).not.toContain(c.rationale)
  })

  it('never leaks gated fields (keywords lists, clusters, checklist)', () => {
    const s = stored()
    s.product_ideas = s.product_ideas.map((i, n) => ({ ...i, description: `unique description ${n}` }))
    const p = buildPreview(s)
    const json = JSON.stringify(p)
    for (const k of s.keyword_clusters.flatMap((c) => c.keywords)) {
      if (k !== s.meta.keyword && !p.ideas.some((i) => i.primary_keyword === k)) expect(json).not.toContain(`"${k}"`)
    }
    for (const step of s.validation_checklist) expect(json).not.toContain(step)
    expect(Object.keys(p.ideas[0]!)).not.toContain('keywords')
    // Locked ideas reveal their title only.
    for (const idea of s.product_ideas.slice(PREVIEW_IDEAS)) expect(json).not.toContain(idea.description)
  })

  it('always shows compliance risks, not market risks', () => {
    const s = stored()
    s.risks = [{ type: 'trademark', note: 'Disney is trademarked' }, { type: 'market', note: 'crowded' }]
    expect(buildPreview(s).risks).toEqual([{ type: 'trademark', note: 'Disney is trademarked' }])
  })
})

describe('free tool inputs', () => {
  it('validates keyword, category and turnstile token', () => {
    expect(FreeToolInput.safeParse({ keyword: 'busy book', turnstile_token: 't' }).success).toBe(true)
    expect(FreeToolInput.safeParse({ keyword: 'x', turnstile_token: 't' }).success).toBe(false)
    expect(FreeToolInput.safeParse({ keyword: 'busy book' }).success).toBe(false)
    expect(FreeToolInput.safeParse({ keyword: 'busy book', turnstile_token: 't', depth: 'deep' }).success).toBe(false)
  })

  it('normalizes the email and checks the claim token format', () => {
    const token = randomToken()
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(LeadInput.parse({ claim_token: token, email: ' Me@Example.COM ' }).email).toBe('me@example.com')
    expect(LeadInput.safeParse({ claim_token: 'short', email: 'me@example.com' }).success).toBe(false)
    expect(LeadInput.safeParse({ claim_token: token, email: 'not-an-email' }).success).toBe(false)
  })

  it('reads the client ip from proxy headers', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }))).toBe('1.2.3.4')
    expect(clientIp(new Headers({ 'cf-connecting-ip': '5.6.7.8', 'x-forwarded-for': '1.2.3.4' }))).toBe('5.6.7.8')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})

describe('turnstile', () => {
  const fakeFetch = (status: number, body: unknown) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

  it('passes only on success=true', async () => {
    expect(await verifyTurnstile('s', 't', '1.2.3.4', fakeFetch(200, { success: true }))).toBe(true)
    expect(await verifyTurnstile('s', 't', '1.2.3.4', fakeFetch(200, { success: false }))).toBe(false)
    expect(await verifyTurnstile('s', 't', null, fakeFetch(500, {}))).toBe(false)
    const throwing = (async () => { throw new Error('network') }) as unknown as typeof fetch
    expect(await verifyTurnstile('s', 't', null, throwing)).toBe(false)
  })
})

describe('welcome email', () => {
  it('has subject, text part, app link and escapes the name', () => {
    const e = welcomeEmail('http://127.0.0.1:5173/', '<b>Ann</b>')
    expect(e.subject).toContain('Welcome')
    expect(e.text).toContain('http://127.0.0.1:5173/apps/research')
    expect(e.html).toContain('&lt;b&gt;Ann&lt;/b&gt;')
    expect(e.html).not.toContain('<b>Ann</b>')
    expect(e.text).toMatch(/not a guarantee of sales/)
  })
})
