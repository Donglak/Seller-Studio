import { describe, expect, it } from 'vitest'
import { allowedOrigins, corsHeadersFor } from '../../supabase/functions/_shared/http'
import { safeRedirectPath } from '@/core/auth/validation'

describe('CORS', () => {
  const allowed = allowedOrigins((k) => ({ ALLOWED_ORIGINS: 'https://app.example.com, http://127.0.0.1:5173/' } as Record<string, string>)[k])

  it('echoes only allowed origins', () => {
    expect(corsHeadersFor('https://app.example.com', allowed)['Access-Control-Allow-Origin']).toBe('https://app.example.com')
    expect(corsHeadersFor('http://127.0.0.1:5173', allowed)['Access-Control-Allow-Origin']).toBe('http://127.0.0.1:5173')
    expect(corsHeadersFor('https://evil.example', allowed)['Access-Control-Allow-Origin']).toBeUndefined()
    expect(corsHeadersFor(null, allowed)['Access-Control-Allow-Origin']).toBeUndefined()
    expect(corsHeadersFor('https://app.example.com', allowed).Vary).toBe('Origin')
  })

  it('falls back to APP_URL, then the local dev origin', () => {
    expect(allowedOrigins((k) => (k === 'APP_URL' ? 'https://seller.example/' : undefined))).toEqual(['https://seller.example'])
    expect(allowedOrigins(() => undefined)).toEqual(['http://127.0.0.1:5173'])
  })
})

describe('post-login redirect', () => {
  it('keeps in-app paths and rejects external targets', () => {
    expect(safeRedirectPath('/apps/research?x=1')).toBe('/apps/research?x=1')
    expect(safeRedirectPath('//evil.com')).toBe('/dashboard')
    expect(safeRedirectPath('/\\evil.com')).toBe('/dashboard')
    expect(safeRedirectPath('https://evil.com')).toBe('/dashboard')
    expect(safeRedirectPath(undefined)).toBe('/dashboard')
    expect(safeRedirectPath(42)).toBe('/dashboard')
  })
})
