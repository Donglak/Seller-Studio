import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 8

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email address.' }))
export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` })

export const registerSchema = z
  .object({ email: emailSchema, password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { error: 'Passwords do not match.', path: ['confirm'] })

/** First validation error message, or null when valid. */
export function firstError(result: { success: boolean; error?: z.ZodError }): string | null {
  if (result.success) return null
  return result.error?.issues[0]?.message ?? 'Invalid input.'
}

/** Post-login destination: in-app paths only (blocks `//evil.com`, `https://…`, `/\evil.com`). */
export function safeRedirectPath(path: unknown, fallback = '/dashboard'): string {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return fallback
  return path
}
