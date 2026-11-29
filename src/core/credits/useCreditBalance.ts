import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'

export const creditKeys = {
  balance: (userId?: string) => ['credits', 'balance', userId] as const,
  history: (userId?: string) => ['credits', 'history', userId] as const,
}

/** Current user's credit balance (read-only; RLS limits to own wallet). */
export function useCreditBalance() {
  const { user } = useAuth()
  return useQuery({
    queryKey: creditKeys.balance(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('credit_wallets').select('balance').maybeSingle()
      if (error) throw error
      return data?.balance ?? 0
    },
  })
}

/** Latest ledger entries for the current user (RLS: own wallet only). */
export function useCreditHistory(limit = 50) {
  const { user } = useAuth()
  return useQuery({
    queryKey: creditKeys.history(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('credit_transactions')
        .select('id, amount, balance_after, transaction_type, description, created_at')
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    },
  })
}
