import { describe, expect, it } from 'vitest'
import { toEtsyTags } from '../../src/modules/research/tags'

describe('toEtsyTags', () => {
  it('lowercases, trims, collapses spaces and dedupes', () => {
    expect(toEtsyTags(['  Nature  Journal ', 'nature journal', 'Kids'])).toEqual({ tags: ['nature journal', 'kids'], skipped: [] })
  })

  it('skips tags over 20 characters', () => {
    const r = toEtsyTags(['homeschool nature journal', 'nature journal'])
    expect(r.tags).toEqual(['nature journal'])
    expect(r.skipped).toEqual(['homeschool nature journal'])
  })

  it('keeps at most 13 tags', () => {
    expect(toEtsyTags(Array.from({ length: 20 }, (_, i) => `tag ${i}`)).tags).toHaveLength(13)
  })
})
