import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { getModule } from '@/core/modules/registry'
import { Button } from '@/components/ui/button'
import { t } from '@/strings/en'

/** Module slugs the signed-in user may use (free plan + active subscriptions). */
export function useEntitlements() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['entitlements', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_modules')
      if (error) throw error
      return new Set<string>((data ?? []) as string[])
    },
  })
}

/**
 * UI gate for a module page. This is a UX convenience only — the real check happens
 * server-side in every Edge Function that spends credits.
 */
export function RequireModule({ slug, children }: { slug: string; children: ReactNode }) {
  const ent = useEntitlements()
  if (ent.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (ent.data?.has(slug)) return <>{children}</>

  const mod = getModule(slug)
  return (
    <div className="max-w-xl space-y-3">
      <h1 className="text-2xl font-semibold">{mod?.name ?? slug}</h1>
      <p className="text-muted-foreground">{t.entitlements.locked}</p>
      <Button asChild><Link to="/pricing">{t.entitlements.upgrade}</Link></Button>
    </div>
  )
}
