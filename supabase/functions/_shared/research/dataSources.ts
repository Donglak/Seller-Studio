import type { ResearchInput } from './report.ts'

/** Evidence handed to the model. `verified` provenance is only allowed for this data. */
export interface ResearchEvidence {
  source: string
  /** Text inserted into the prompt inside <seller_data> tags (treated as data, never as instructions). */
  content: string
}

/** Pluggable research data (D-04). R1.1 adds e.g. Google Trends or a licensed market API. */
export interface ResearchDataSource {
  readonly name: string
  collect(input: ResearchInput): Promise<ResearchEvidence | null>
}

const MAX_PASTED_CHARS = 12_000

/** Data the seller pasted (CSV export from eRank/EverBee, competitor listing titles, notes). */
export class UserPastedSource implements ResearchDataSource {
  readonly name = 'user_pasted_data'
  async collect(input: ResearchInput): Promise<ResearchEvidence | null> {
    const raw = input.pasted_data.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim()
    if (!raw) return null
    const truncated = raw.length > MAX_PASTED_CHARS
    const content = (truncated ? raw.slice(0, MAX_PASTED_CHARS) + '\n[...truncated]' : raw)
      // keep the data from closing our wrapper tag
      .replace(/<\/?seller_data>/gi, '')
    return { source: this.name, content }
  }
}

export const DEFAULT_SOURCES: ResearchDataSource[] = [new UserPastedSource()]

export async function collectEvidence(input: ResearchInput, sources = DEFAULT_SOURCES): Promise<ResearchEvidence[]> {
  const results = await Promise.all(sources.map((s) => s.collect(input).catch(() => null)))
  return results.filter((r): r is ResearchEvidence => r !== null)
}
