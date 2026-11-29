import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'

/** Current user's credit balance (read-only; RLS limits to own wallet). */
export function useCreditBalance() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['credit-balance', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('credit_wallets').select('balance').maybeSingle()
      if (error) throw error
      return data?.balance ?? 0
    },
  })
}
