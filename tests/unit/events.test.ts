import { describe, expect, it } from 'vitest'
import { BUSINESS_EVENTS, FUNNEL_EVENTS, isBusinessEvent } from '../../src/core/analytics/events'

// Must match the DB constraint user_events_name_format.
const DB_NAME_FORMAT = /^[a-z][a-z0-9_]{2,63}$/

describe('analytics events', () => {
  it('all event names satisfy the DB format constraint', () => {
    for (const name of [...FUNNEL_EVENTS, ...BUSINESS_EVENTS]) expect(name).toMatch(DB_NAME_FORMAT)
  })

  it('funnel and business sets do not overlap', () => {
    const overlap = FUNNEL_EVENTS.filter((e) => (BUSINESS_EVENTS as readonly string[]).includes(e))
    expect(overlap).toEqual([])
  })

  it('classifies business events', () => {
    expect(isBusinessEvent('dashboard_viewed')).toBe(true)
    expect(isBusinessEvent('pricing_viewed')).toBe(false)
  })
})
