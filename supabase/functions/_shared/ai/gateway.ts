import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { z } from 'zod'
import { costUsd, TASKS, type AiTask, type UsageLine } from './models.ts'

export interface AiResult<T> {
  data: T
  model: string
  servedByFallback: boolean
  usage: { input_tokens: number; output_tokens: number }
  costUsd: number
  latencyMs: number
}

/** Thrown for failures that should fail the job (and refund). `code` is safe to show users. */
export class AiError extends Error {
  constructor(
    public code: 'refused' | 'truncated' | 'invalid_output' | 'rate_limited' | 'provider_error' | 'not_configured',
    message: string,
    public usage?: { model: string; input_tokens: number; output_tokens: number; costUsd: number },
  ) {
    super(message)
  }
}

export interface AiProvider {
  generate<T>(task: AiTask, req: { system: string; user: string; schema: z.ZodType<T> }): Promise<AiResult<T>>
}

// ---------------------------------------------------------------------------
// Anthropic (Claude API) — structured outputs via betaZodOutputFormat.
// ---------------------------------------------------------------------------
export class AnthropicProvider implements AiProvider {
  private client: Anthropic

  constructor(apiKey: string) {
    // SDK retries 408/409/429/5xx + connection errors (2 retries) with backoff.
    this.client = new Anthropic({ apiKey, maxRetries: 2 })
  }

  async generate<T>(task: AiTask, req: { system: string; user: string; schema: z.ZodType<T> }): Promise<AiResult<T>> {
    const cfg = TASKS[task]
    const started = Date.now()
    let response
    try {
      response = await this.client.beta.messages.parse(
        {
          model: cfg.model,
          max_tokens: cfg.maxTokens,
          system: req.system,
          messages: [{ role: 'user', content: req.user }],
          output_config: { effort: cfg.effort, format: betaZodOutputFormat(req.schema) },
          ...(cfg.fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        },
        { timeout: cfg.timeoutMs },
      )
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new AiError('rate_limited', 'AI provider is busy. Please try again shortly.')
      if (err instanceof Anthropic.AuthenticationError) throw new AiError('not_configured', 'AI provider is not configured.')
      if (err instanceof Anthropic.APIError) throw new AiError('provider_error', `AI provider error (${err.status ?? 'network'}).`)
      throw new AiError('provider_error', 'AI provider request failed.')
    }

    const latencyMs = Date.now() - started
    const iterations = (response.usage.iterations ?? []) as UsageLine[]
    const lines: UsageLine[] = iterations.length > 0 ? iterations : [{ ...response.usage, model: response.model }]
    const usage = { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens }
    const cost = costUsd(lines, cfg.model)
    const servedByFallback = iterations.some((i) => (i as { type?: string }).type === 'fallback_message')
    const usageInfo = { model: response.model, ...usage, costUsd: cost }

    if (response.stop_reason === 'refusal') {
      throw new AiError('refused', 'This request could not be processed. Try a different keyword.', usageInfo)
    }
    if (response.stop_reason === 'max_tokens') {
      throw new AiError('truncated', 'The report was too long to finish. Please try again.', usageInfo)
    }
    if (response.parsed_output == null) {
      throw new AiError('invalid_output', 'The AI returned an unexpected format. Please try again.', usageInfo)
    }

    return { data: response.parsed_output as T, model: response.model, servedByFallback, usage, costUsd: cost, latencyMs }
  }
}

// ---------------------------------------------------------------------------
// Fake provider — deterministic output for local dev, tests and CI (AI_PROVIDER=fake).
// ---------------------------------------------------------------------------
export class FakeProvider implements AiProvider {
  constructor(private fixture: (task: AiTask, user: string) => unknown) {}

  async generate<T>(task: AiTask, req: { system: string; user: string; schema: z.ZodType<T> }): Promise<AiResult<T>> {
    const raw = this.fixture(task, req.user)
    if (raw instanceof Error) throw new AiError('provider_error', raw.message)
    const data = req.schema.parse(raw)
    return {
      data,
      model: `fake:${TASKS[task].model}`,
      servedByFallback: false,
      usage: { input_tokens: 0, output_tokens: 0 },
      costUsd: 0,
      latencyMs: 1,
    }
  }
}
