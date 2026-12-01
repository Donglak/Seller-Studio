import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { creditKeys } from '@/core/credits/useCreditBalance'
import { track } from '@/core/analytics/analytics'
import type { SellablePlan } from '@shared/billing/types'
import { openPaddleCheckout } from './providers/paddle/openCheckout'

export const LIVE_STATUSES = ['trialing', 'active', 'past_due'] as const

export const subscriptionKeys = {
  current: (userId?: string) => ['subscription', userId] as const,
}

export class BillingApiError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function invoke<T>(name: string, body: Record<string, unknown>, fallback: string): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = (await error.context.json().catch(() => null)) as { error?: { code: string; message: string } } | null
      throw new BillingApiError(payload?.error?.code ?? 'error', payload?.error?.message ?? fallback)
    }
    throw new BillingApiError('network', 'Could not reach the server. Check your connection and try again.')
  }
  return data!
}

/** Latest subscription of the signed-in user (RLS: own rows only), or null when on the Free plan. */
export function useSubscription(options: { pollWhileInactive?: boolean } = {}) {
  const { user } = useAuth()
  return useQuery({
    queryKey: subscriptionKeys.current(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('id, provider, status, current_period_start, current_period_end, cancel_at_period_end, plans(code, name, interval, price_cents, credits_per_period)')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
    // After checkout the webhook may land a few seconds later.
    refetchInterval: (q) =>
      options.pollWhileInactive && !(q.state.data && (LIVE_STATUSES as readonly string[]).includes(q.state.data.status)) ? 2000 : false,
  })
}

export function isLive(status: string | undefined): boolean {
  return !!status && (LIVE_STATUSES as readonly string[]).includes(status)
}

type CheckoutResponse =
  | { provider: 'paddle'; transaction_id: string }
  | { provider: 'dev'; status: string }

/**
 * Starts checkout for a plan. Resolves 'completed' once payment is done (Paddle) or the dev
 * subscription is active; 'closed' if the user closed the Paddle overlay.
 */
export function useCheckout() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (planCode: SellablePlan): Promise<'completed' | 'closed'> => {
      void track('checkout_started', { plan: planCode }, user?.id)
      const res = await invoke<CheckoutResponse>('create-checkout', { plan_code: planCode }, 'Could not start checkout.')
      if (res.provider === 'dev') return 'completed'
      return openPaddleCheckout(res.transaction_id)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: subscriptionKeys.current(user?.id) })
      void qc.invalidateQueries({ queryKey: ['entitlements', user?.id] })
      void qc.invalidateQueries({ queryKey: creditKeys.balance(user?.id) })
      void qc.invalidateQueries({ queryKey: creditKeys.history(user?.id) })
    },
  })
}

/** Opens the provider's self-service portal (payment method, cancellation) in a new tab. */
export function useBillingPortal() {
  return useMutation({
    mutationFn: async () => {
      const win = window.open('', '_blank')   // open synchronously so pop-up blockers allow it
      try {
        const { url } = await invoke<{ url: string }>('billing-portal', {}, 'Could not open the billing portal.')
        if (win) win.location.href = url
        else window.location.href = url
      } catch (e) {
        win?.close()
        throw e
      }
    },
  })
}
