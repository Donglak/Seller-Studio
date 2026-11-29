import { Link } from 'react-router'
import { BRAND } from '@/config/brand'
import { Button } from '@/components/ui/button'
import { t } from '@/strings/en'

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <span className="font-semibold">{BRAND.name}</span>
        <Button asChild variant="ghost" size="sm"><Link to="/login">{t.landing.login}</Link></Button>
      </header>
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-sm font-medium text-muted-foreground">{BRAND.name} · {BRAND.audience}</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">{t.landing.headline}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{t.landing.sub}</p>
        {/* Sprint 6: anonymous Free Tool (Turnstile + partial result + email gate) replaces this CTA. */}
        <Button asChild size="lg" className="mt-8"><Link to="/register">{t.landing.cta}</Link></Button>
      </section>
    </div>
  )
}
