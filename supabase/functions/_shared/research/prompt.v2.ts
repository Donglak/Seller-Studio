import type { ResearchEvidence } from './dataSources.ts'
import type { Depth, ResearchInput } from './report.ts'
import { buildUserPromptV1, SYSTEM_PROMPT_V1 } from './prompt.v1.ts'

// v2 (2026-11-30), from the first real runs:
// - criteria without evidence get a neutral score instead of a confident guess
//   (v1: "competition" marked "unavailable" but scored 40);
// - keywords must fit Etsy's 20-character tag limit (v1: most keywords were 21–30 characters).
export const SYSTEM_PROMPT_V2 = `${SYSTEM_PROMPT_V1}

Etsy tag rules for every keyword you return (product idea keywords and keyword clusters):
- At most 20 characters including spaces, because each keyword is meant to be used directly as an Etsy listing tag.
- Prefer 2–3 short words. Shorten instead of dropping meaning (e.g. "kids nature journal" not "nature journal printable for kids").
- Give each product idea 8 to 13 keywords.

Scoring without evidence:
- If you cannot genuinely assess a criterion, set its score to 50 (neutral), mark it "unavailable", and say in the rationale which data would let the seller assess it.
- Use "estimated" only when general market knowledge supports a directional judgement; then explain the reasoning in the rationale.`

export const buildUserPromptV2 = (input: ResearchInput, evidence: ResearchEvidence[], depth: Depth): string =>
  buildUserPromptV1(input, evidence, depth)
