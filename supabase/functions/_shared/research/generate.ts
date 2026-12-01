// One AI research run: evidence → prompt → structured output → normalized, scored, stored shape.
// Shared by research-generate (signed-in, async job) and free-tool (anonymous, synchronous).
import type { AiProvider, AiResult } from '../ai/gateway.ts'
import { TASKS, type AiTask } from '../ai/models.ts'
import { collectEvidence } from './dataSources.ts'
import { buildUserPromptV2, SYSTEM_PROMPT_V2 } from './prompt.v2.ts'
import {
  normalizeReport, PROMPT_VERSION, ReportAi, scoreFromCriteria, type ResearchInput, type StoredReport,
} from './report.ts'

export interface IdeaRow {
  title: string
  keyword: string
  niche: string
  score: number
  data: ReportAi['product_ideas'][number]
}

export interface GeneratedReport {
  stored: StoredReport
  score: number
  ideas: IdeaRow[]
  result: AiResult<ReportAi>
}

export async function generateReport(
  ai: AiProvider, task: AiTask, input: ResearchInput, warnings: string[],
): Promise<GeneratedReport> {
  const evidence = await collectEvidence(input)
  const result = await ai.generate(task, {
    system: SYSTEM_PROMPT_V2,
    user: buildUserPromptV2(input, evidence, input.depth),
    schema: ReportAi,
  })
  const report = normalizeReport(result.data, TASKS[task].maxIdeas)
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
  return { stored, score, ideas, result }
}
