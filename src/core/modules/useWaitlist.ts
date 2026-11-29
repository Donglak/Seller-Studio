import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'

/** Waitlist status for a planned module + join action (idempotent server-side). */
export function useWaitlist(slug: string) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['waitlist', user?.id, slug] as const

  const status = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('waitlist_entries')
        .select('module_id, modules!inner(slug)')
        .eq('modules.slug', slug)
        .maybeSingle()
      if (error) throw error
      return !!data
    },
  })

  const join = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('join_waitlist', { p_slug: slug })
      if (error) throw error
    },
    onSuccess: () => qc.setQueryData(key, true),
  })

  return { joined: status.data ?? false, loading: status.isPending, join }
}
