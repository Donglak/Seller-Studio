// AI provider from secrets: AI_PROVIDER=fake ⇒ deterministic fixture (no cost), else Claude.
import { AnthropicProvider, FakeProvider, type AiProvider } from './gateway.ts'
import { fakeResearchReport } from '../research/fixture.ts'

export function aiProviderFromEnv(): AiProvider | null {
  if (Deno.env.get('AI_PROVIDER') === 'fake') return new FakeProvider(fakeResearchReport)
  const key = Deno.env.get('ANTHROPIC_API_KEY')
  return key ? new AnthropicProvider(key) : null
}
