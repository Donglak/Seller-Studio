import { useMutation } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase, appUrl } from '@/lib/supabase'
import { track } from '@/core/analytics/analytics'
import type { FreeToolResponse } from '@shared/funnel/freeTool'

/** Claim token kept until the magic link brings the visitor back (/claim). */
export const PENDING_CLAIM_KEY = 'free_tool_claim'

export class FreeToolError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = (await error.context.json().catch(() => null)) as { error?: { code: string; message: string } } | null
      throw new FreeToolError(payload?.error?.code ?? 'error', payload?.error?.message ?? 'Something went wrong. Please try again.')
    }
    throw new FreeToolError('network', 'Could not reach the server. Check your connection and try again.')
  }
  return data!
}

export interface RunInput {
  keyword: string
  category: string
  target_market: string
  turnstile_token: string
}

export function useRunFreeTool() {
  return useMutation({
    mutationFn: async (input: RunInput) => {
      void track('free_tool_started', { category: input.category, market: input.target_market })
      const res = await invoke<FreeToolResponse>('free-tool', { ...input })
      void track('free_product_generated', { score: res.preview.score, category: res.preview.category })
      return res
    },
  })
}

/** Email gate: store the lead, then Supabase Auth emails a magic link that returns to /claim. */
export function useEmailGate() {
  return useMutation({
    mutationFn: async ({ email, claimToken }: { email: string; claimToken: string }) => {
      await invoke<{ ok: true }>('free-tool-lead', { email, claim_token: claimToken })
      localStorage.setItem(PENDING_CLAIM_KEY, claimToken)
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: appUrl(`/claim?token=${encodeURIComponent(claimToken)}`), shouldCreateUser: true },
      })
      if (error) throw new FreeToolError('auth', error.status === 429 ? 'Too many emails requested. Wait a minute and try again.' : 'Could not send the sign-in link. Please try again.')
      void track('email_submitted', { source: 'free_tool' })
      return email
    },
  })
}
