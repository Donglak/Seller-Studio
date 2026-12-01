import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { BRAND } from '@/config/brand'
import { isLive, useCheckout, useSubscription } from '@/core/subscription/useSubscription'
import { SELLABLE_PLANS, type SellablePlan } from '@shared/billing/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

const isSellable = (code: string): code is SellablePlan => (SELLABLE_PLANS as readonly string[]).includes(code)

// Plan list from the catalog (active plans only, D-12) with checkout through the PaymentAdapter.
export function PricingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const sub = useSubscription()
  const checkout = useCheckout()
  const currentCode = isLive(sub.data?.status) ? sub.data?.plans?.code : undefined

  const buy = (code: SellablePlan) =>
    checkout.mutate(code, { onSuccess: (r) => { if (r === 'completed') void navigate('/billing?checkout=success') } })
  const plans = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plans')
        .select('code, name, price_cents, interval, credits_per_period')
        .order('price_cents')
      if (error) throw error
      return data
    },
  })

  useEffect(() => { trackOncePerSession('pricing_viewed', {}, user?.id) }, [user?.id])

  const price = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link to={user ? '/dashboard' : '/'} className="text-sm font-semibold">{BRAND.name}</Link>
      <h1 className="mt-6 text-3xl font-bold">{t.pricing.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.pricing.sub}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.data?.map((p) => (
          <Card key={p.code}>
            <CardHeader>
              <CardTitle>{p.name}</CardTitle>
              <CardDescription>{t.pricing.credits(p.credits_per_period)}</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-3xl font-bold">{price(p.price_cents)}</span>
              {p.interval !== 'none' && (
                <span className="text-sm text-muted-foreground">{p.interval === 'year' ? t.pricing.perYear : t.pricing.perMonth}</span>
              )}
            </CardContent>
            <CardFooter>
              {p.code === 'free' ? (
                <Button asChild variant="outline" className="w-full"><Link to={user ? '/dashboard' : '/register'}>{user ? t.nav.dashboard : t.landing.cta}</Link></Button>
              ) : !user ? (
                <Button asChild className="w-full"><Link to="/register">{t.pricing.signInToBuy}</Link></Button>
              ) : currentCode === p.code ? (
                <Button className="w-full" variant="secondary" disabled>{t.pricing.current}</Button>
              ) : currentCode ? (
                <Button asChild variant="outline" className="w-full"><Link to="/billing">{t.pricing.manage}</Link></Button>
              ) : isSellable(p.code) ? (
                <Button className="w-full" disabled={checkout.isPending} onClick={() => buy(p.code as SellablePlan)}>
                  {checkout.isPending && checkout.variables === p.code ? t.pricing.working : t.pricing.buy}
                </Button>
              ) : null}
            </CardFooter>
          </Card>
        ))}
      </div>
      {checkout.error && <p role="alert" className="mt-4 text-sm text-destructive">{checkout.error.message}</p>}
      <p className="mt-6 text-xs text-muted-foreground">{t.pricing.secureNote}</p>
      <nav className="mt-3 flex flex-wrap gap-4 text-xs" aria-label={t.legal.nav}>
        <Link to="/terms" className="underline underline-offset-4">{t.legal.terms}</Link>
        <Link to="/privacy" className="underline underline-offset-4">{t.legal.privacy}</Link>
        <Link to="/refunds" className="underline underline-offset-4">{t.legal.refunds}</Link>
      </nav>
    </div>
  )
}
