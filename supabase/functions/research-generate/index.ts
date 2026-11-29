// POST /functions/v1/research-generate
// Validates input, checks entitlement, reserves credits, creates an ai_jobs row and returns 202.
// The AI call runs in the background (EdgeRuntime.waitUntil); the client watches ai_jobs via Realtime.
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient, userFromRequest } from '../_shared/supabase.ts'
import { AiError, AnthropicProvider, FakeProvider, type AiProvider } from '../_shared/ai/gateway.ts'
import { TASKS, type AiTask } from '../_shared/ai/models.ts'
import {
  CREDIT_COST, PROMPT_VERSION, ReportAi, ResearchInput, normalizeReport, scoreFromCriteria, type StoredReport,
} from '../_shared/research/report.ts'
import { collectEvidence } from '../_shared/research/dataSources.ts'
import { buildUserPromptV1, SYSTEM_PROMPT_V1 } from '../_shared/research/prompt.v1.ts'
import { trademarkWarnings } from '../_shared/research/trademarks.ts'
import { fakeResearchReport } from '../_shared/research/fixture.ts'

function provider(): AiProvider | null {
  if (Deno.env.get('AI_PROVIDER') === 'fake') return new FakeProvider(fakeResearchReport)
  const key = Deno.env.get('ANTHROPIC_API_KEY')
  return key ? new AnthropicProvider(key) : null
}

const PG_ERRORS: Record<string, [number, string, string]> = {
  insufficient_credits: [402, 'insufficient_credits', 'Not enough credits for this report.'],
  too_many_jobs: [429, 'too_many_jobs', 'You already have reports in progress. Please wait for them to finish.'],
  not_workspace_member: [403, 'forbidden', 'You do not have access to this workspace.'],
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const user = await userFromRequest(req)
  if (!user) return errorJson(401, 'unauthorized', 'Please sign in.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorJson(400, 'invalid_input', 'Request body must be JSON.')
  }
  const parsed = ResearchInput.safeParse(body)
  if (!parsed.success) {
    return errorJson(400, 'invalid_input', parsed.error.issues[0]?.message ?? 'Invalid input.', {
      field: parsed.error.issues[0]?.path.join('.'),
    })
  }
  const input = parsed.data
  const task: AiTask = input.depth === 'deep' ? 'research.deep' : 'research.lite'

  const ai = provider()
  if (!ai) return errorJson(503, 'not_configured', 'Research is temporarily unavailable.')

  const db = adminClient()

  // Housekeeping: fail + refund this user's jobs stuck > 10 minutes.
  await db.rpc('research_fail_stale_jobs', { p_user: user.id })

  // Entitlement (server-side source of truth).
  const { data: modules, error: entErr } = await db.rpc('user_modules', { p_user: user.id })
  if (entErr) return errorJson(500, 'internal', 'Could not verify your plan.')
  if (!(modules as string[]).includes('research')) return errorJson(403, 'not_entitled', 'Your plan does not include Opportunity Finder.')
  if (input.depth === 'deep') {
    const { data: deepOk } = await db.rpc('user_allows_deep', { p_user: user.id })
    if (!deepOk) return errorJson(403, 'deep_not_entitled', 'Deep reports are available on paid plans.')
  }

  const warnings = trademarkWarnings(`${input.keyword} ${input.target_audience}`)
  const cost = CREDIT_COST[input.depth]

  const { data: created, error: createErr } = await db.rpc('research_create_job', {
    p_user: user.id,
    p_workspace: input.workspace_id,
    p_title: input.keyword,
    p_job_type: task,
    p_cost: cost,
    p_input: {
      keyword: input.keyword,
      category: input.category,
      target_market: input.target_market,
      target_audience: input.target_audience,
      depth: input.depth,
      has_pasted_data: input.pasted_data.length > 0,
    },
  })
  if (createErr) {
    const known = Object.entries(PG_ERRORS).find(([k]) => createErr.message.includes(k))
    if (known) {
      const [status, code, message] = known[1]
      return errorJson(status, code, message)
    }
    console.error('research_create_job failed', createErr.message)
    return errorJson(500, 'internal', 'Could not start the report.')
  }
  const { job_id, project_id } = (created as { job_id: string; project_id: string }[])[0]!

  EdgeRuntime.waitUntil(runJob({ jobId: job_id, userId: user.id, task, input, warnings, ai }))

  return json({ job_id, project_id, status: 'queued', credits_reserved: cost, warnings }, 202)
})

async function runJob(args: {
  jobId: string
  userId: string
  task: AiTask
  input: ResearchInput
  warnings: string[]
  ai: AiProvider
}): Promise<void> {
  const { jobId, userId, task, input, warnings, ai } = args
  const db = adminClient()
  const cfg = TASKS[task]

  const logUsage = (u: { model: string; input_tokens: number; output_tokens: number; costUsd: number }, latencyMs: number | null) =>
    db.from('ai_usage_logs').insert({
      job_id: jobId, user_id: userId, provider: u.model.startsWith('fake:') ? 'fake' : 'anthropic', model: u.model,
      prompt_version: PROMPT_VERSION, input_tokens: u.input_tokens, output_tokens: u.output_tokens,
      cost_usd: u.costUsd, latency_ms: latencyMs,
    })

  try {
    await db.rpc('research_start_job', { p_job: jobId })

    const evidence = await collectEvidence(input)
    const result = await ai.generate(task, {
      system: SYSTEM_PROMPT_V1,
      user: buildUserPromptV1(input, evidence, input.depth),
      schema: ReportAi,
    })
    await logUsage({ model: result.model, ...result.usage, costUsd: result.costUsd }, result.latencyMs)

    const report = normalizeReport(result.data, cfg.maxIdeas)
    const score = scoreFromCriteria(report.score_criteria)
    const stored: StoredReport = {
      ...report,
      meta: {
        keyword: input.keyword,
        category: input.category,
        target_market: input.target_market,
        depth: input.depth,
        score,
        warnings,
        data_sources: evidence.map((e) => e.source),
        prompt_version: PROMPT_VERSION,
        model: result.model,
        generated_at: new Date().toISOString(),
      },
    }
    const ideas = report.product_ideas.map((i) => ({
      title: i.title, keyword: i.primary_keyword, niche: input.category, score, data: i,
    }))

    const { error } = await db.rpc('research_complete_job', {
      p_job: jobId, p_report: stored, p_score: score, p_prompt_version: PROMPT_VERSION, p_model: result.model, p_ideas: ideas,
    })
    if (error) throw new Error(`complete failed: ${error.message}`)
  } catch (err) {
    const message = err instanceof AiError ? err.message : 'Something went wrong while generating the report. Your credits were refunded.'
    if (err instanceof AiError && err.usage) await logUsage(err.usage, null)
    console.error('research job failed', jobId, err instanceof Error ? err.message : err)
    await db.rpc('research_fail_job', { p_job: jobId, p_error: message })
  }
}
