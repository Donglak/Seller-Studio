import { useEffect } from 'react'
import { useSearchParams, Link } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/core/auth/AuthProvider'
import { creditKeys } from '@/core/credits/useCreditBalance'
import { supabase } from '@/lib/supabase'
import { isLive, useBillingPortal, useSubscription } from '@/core/subscription/useSubscription'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—')
const fmtPrice = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`

export function BillingPage() {
  const [params] = useSearchParams()
  const justPaid = params.get('checkout') === 'success'
  const sub = useSubscription({ pollWhileInactive: justPaid })
  const portal = useBillingPortal()
  const freePlan = useQuery({
    queryKey: ['plans', 'free'],
    queryFn: async () => {
      const { data, error } = await supabase.from('plans').select('credits_per_period').eq('code', 'free').single()
      if (error) throw error
      return data
    },
  })

  const s = sub.data
  const live = isLive(s?.status)
  const plan = s?.plans

  // The webhook (not the checkout overlay) grants credits and access: refresh them once the plan is live.
  const qc = useQueryClient()
  const { user } = useAuth()
  useEffect(() => {
    if (!justPaid || !live) return
    void qc.invalidateQueries({ queryKey: creditKeys.balance(user?.id) })
    void qc.invalidateQueries({ queryKey: creditKeys.history(user?.id) })
    void qc.invalidateQueries({ queryKey: ['entitlements', user?.id] })
  }, [justPaid, live, qc, user?.id])

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.billing.title}</h1>
        <p className="text-sm text-muted-foreground">{t.billing.sub}</p>
      </div>

      {justPaid && (
        <p role="status" className="rounded border bg-accent px-3 py-2 text-sm">
          {live ? t.billing.activated : t.billing.activating}
        </p>
      )}

      {sub.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : live && plan ? (
        <Card>
          <CardHeader>
            <CardDescription>{t.billing.plan}</CardDescription>
            <CardTitle className="flex flex-wrap items-center gap-2 text-xl">
              {plan.name}
              <Badge variant={s.status === 'past_due' ? 'destructive' : 'secondary'}>{t.billing.status[s.status] ?? s.status}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              <span className="font-medium">{fmtPrice(plan.price_cents)}</span>
              <span className="text-muted-foreground">{plan.interval === 'year' ? t.pricing.perYear : t.pricing.perMonth}</span>
              {' · '}{t.billing.creditsPerMonth(plan.credits_per_period)}
            </p>
            <p className="text-muted-foreground">
              {s.cancel_at_period_end ? t.billing.endsOn(fmtDate(s.current_period_end)) : t.billing.renews(fmtDate(s.current_period_end))}
            </p>
            {s.status === 'past_due' && <p className="text-destructive">{t.billing.pastDue}</p>}
          </CardContent>
          <CardFooter className="flex flex-col items-start gap-2">
            {s.provider === 'paddle' ? (
              <Button onClick={() => portal.mutate()} disabled={portal.isPending}>
                {portal.isPending ? t.billing.opening : t.billing.manage}
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">{t.billing.devNote}</p>
            )}
            {portal.error && <p role="alert" className="text-sm text-destructive">{portal.error.message}</p>}
          </CardFooter>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardDescription>{t.billing.plan}</CardDescription>
            <CardTitle className="text-xl">{t.billing.freePlan}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-muted-foreground">
            <p>{t.billing.freeDesc(freePlan.data?.credits_per_period ?? 3)}</p>
            {s?.status === 'canceled' && plan && <p>{t.billing.canceled(plan.name)}</p>}
          </CardContent>
          <CardFooter>
            <Button asChild><Link to="/pricing">{t.billing.seePlans}</Link></Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}
