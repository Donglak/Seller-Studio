import { describe, expect, it } from 'vitest'
import { emailSchema, firstError, registerSchema } from '../../src/core/auth/validation'

describe('auth validation', () => {
  it('normalizes email', () => {
    expect(emailSchema.parse('  Seller@Example.COM ')).toBe('seller@example.com')
  })

  it('rejects invalid email', () => {
    expect(firstError(emailSchema.safeParse('not-an-email'))).toMatch(/valid email/)
  })

  it('requires matching passwords of min length', () => {
    expect(firstError(registerSchema.safeParse({ email: 'a@b.co', password: 'short', confirm: 'short' }))).toMatch(/at least 8/)
    expect(firstError(registerSchema.safeParse({ email: 'a@b.co', password: 'longenough', confirm: 'different1' }))).toMatch(/do not match/)
    expect(registerSchema.safeParse({ email: 'a@b.co', password: 'longenough', confirm: 'longenough' }).success).toBe(true)
  })
})
