import { useEffect } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { BRAND } from '@/config/brand'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

// Read-only plan list from the catalog (active plans only, D-12). Checkout arrives in Sprint 5.
export function PricingPage() {
  const { user } = useAuth()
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
              ) : (
                <Button className="w-full" disabled>{t.pricing.checkoutSoon}</Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
