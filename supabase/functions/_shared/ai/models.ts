// Per-task model configuration (D-05). Prices are USD per 1M tokens (Anthropic first-party, 2026-11).
export const PRICING: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
}

export type AiTask = 'research.lite' | 'research.deep'

export interface TaskConfig {
  model: string
  effort: 'low' | 'medium' | 'high'
  maxTokens: number
  maxIdeas: number
  timeoutMs: number
  /** Server-side refusal fallback ("default" routing). Not available for Haiku. */
  fallback: boolean
}

export const TASKS: Record<AiTask, TaskConfig> = {
  'research.lite': { model: 'claude-haiku-5-5', effort: 'low', maxTokens: 8_000, maxIdeas: 3, timeoutMs: 90_000, fallback: false },
  'research.deep': { model: 'claude-sonnet-5-5', effort: 'medium', maxTokens: 16_000, maxIdeas: 8, timeoutMs: 240_000, fallback: true },
}

export interface UsageLine {
  model: string | null
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens?: number | null
  cache_creation_input_tokens?: number | null
}

/** Cost in USD for one or more usage lines (per-iteration lines when a fallback model served part of the call). */
export function costUsd(lines: UsageLine[], defaultModel: string): number {
  let total = 0
  for (const l of lines) {
    const p = PRICING[l.model ?? defaultModel] ?? PRICING[defaultModel]
    if (!p) continue
    total +=
      (l.input_tokens * p.input +
        l.output_tokens * p.output +
        (l.cache_read_input_tokens ?? 0) * p.cacheRead +
        (l.cache_creation_input_tokens ?? 0) * p.cacheWrite) /
      1_000_000
  }
  return Math.round(total * 1_000_000) / 1_000_000
}
