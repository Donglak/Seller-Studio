// POST /functions/v1/free-tool — anonymous Lite run (D-14). Called with the anon key, no user session.
// Turnstile + 1 run per IP per day + global daily cap. Runs synchronously (~20 s) and returns a partial
// preview plus a one-time claim token; the full report is kept server-side until claimed.
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient } from '../_shared/supabase.ts'
import { AiError } from '../_shared/ai/gateway.ts'
import { aiProviderFromEnv } from '../_shared/ai/fromEnv.ts'
import { randomToken, sha256Hex } from '../_shared/crypto.ts'
import { buildPreview, clientIp, FreeToolInput, type FreeToolResponse } from '../_shared/funnel/freeTool.ts'
import { verifyTurnstile } from '../_shared/funnel/turnstile.ts'
import { generateReport } from '../_shared/research/generate.ts'
import { PROMPT_VERSION, type ResearchInput } from '../_shared/research/report.ts'
import { trademarkWarnings } from '../_shared/research/trademarks.ts'

const env = (k: string) => Deno.env.get(k)?.trim() || undefined
const intEnv = (k: string, d: number) => {
  const n = Number(env(k))
  return Number.isInteger(n) && n > 0 ? n : d
}

const LIMIT_ERRORS: Record<string, [number, string, string]> = {
  free_tool_ip_limit: [429, 'free_tool_limit', 'You have used today’s free report. Create a free account to run more.'],
  free_tool_daily_cap: [429, 'free_tool_busy', 'The free tool is very busy right now. Create a free account to run a report.'],
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorJson(400, 'invalid_input', 'Request body must be JSON.')
  }
  const parsed = FreeToolInput.safeParse(body)
  if (!parsed.success) {
    return errorJson(400, 'invalid_input', parsed.error.issues[0]?.message ?? 'Invalid input.', {
      field: parsed.error.issues[0]?.path.join('.'),
    })
  }
  const input = parsed.data

  const turnstileSecret = env('TURNSTILE_SECRET_KEY')
  const salt = env('FREE_TOOL_IP_SALT')
  const ai = aiProviderFromEnv()
  if (!turnstileSecret || !salt || !ai) return errorJson(503, 'not_configured', 'The free tool is temporarily unavailable.')

  const ip = clientIp(req.headers)
  if (!(await verifyTurnstile(turnstileSecret, input.turnstile_token, ip))) {
    return errorJson(403, 'verification_failed', 'Verification failed. Please try again.')
  }

  const db = adminClient()
  const claimToken = randomToken()
  const { data: runId, error: startErr } = await db.rpc('free_tool_start', {
    p_ip_hash: await sha256Hex(`${salt}:${ip}`),
    p_token_hash: await sha256Hex(claimToken),
    p_keyword: input.keyword,
    p_category: input.category,
    p_market: input.target_market,
    p_per_ip: intEnv('FREE_TOOL_PER_IP', 1),
    p_daily_cap: intEnv('FREE_TOOL_DAILY_CAP', 300),
  })
  if (startErr) {
    const known = Object.entries(LIMIT_ERRORS).find(([k]) => startErr.message.includes(k))
    if (known) return errorJson(...known[1])
    console.error('free_tool_start', startErr.message)
    return errorJson(500, 'internal', 'Could not start the report.')
  }

  // Same pipeline as signed-in Lite reports; no workspace yet (assigned on claim).
  const research: ResearchInput = {
    workspace_id: '00000000-0000-0000-0000-000000000000',
    keyword: input.keyword,
    category: input.category,
    target_market: input.target_market,
    target_audience: '',
    depth: 'lite',
    pasted_data: '',
  }
  const warnings = trademarkWarnings(input.keyword)
  const logUsage = (u: { model: string; input_tokens: number; output_tokens: number; costUsd: number }, latencyMs: number | null) =>
    db.from('ai_usage_logs').insert({
      anonymous_report_id: runId, provider: u.model.startsWith('fake:') ? 'fake' : 'anthropic', model: u.model,
      prompt_version: PROMPT_VERSION, input_tokens: u.input_tokens, output_tokens: u.output_tokens,
      cost_usd: u.costUsd, latency_ms: latencyMs,
    })

  try {
    const { stored, score, ideas, result } = await generateReport(ai, 'research.lite', research, warnings)
    await logUsage({ model: result.model, ...result.usage, costUsd: result.costUsd }, result.latencyMs)
    const { error } = await db.rpc('free_tool_complete', {
      p_id: runId, p_report: stored, p_ideas: ideas, p_score: score, p_prompt_version: PROMPT_VERSION, p_model: result.model,
    })
    if (error) throw new Error(`free_tool_complete: ${error.message}`)
    const response: FreeToolResponse = { claim_token: claimToken, preview: buildPreview(stored) }
    return json(response)
  } catch (err) {
    if (err instanceof AiError && err.usage) await logUsage(err.usage, null)
    console.error('free-tool run failed', runId, err instanceof Error ? err.message : err)
    await db.rpc('free_tool_fail', { p_id: runId, p_error: err instanceof Error ? err.message : 'failed' })
    return errorJson(502, 'generation_failed', 'We could not generate this report. Please try again in a moment.')
  }
})
