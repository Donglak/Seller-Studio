import { Link } from 'react-router'
import { BRAND } from '@/config/brand'
import { t } from '@/strings/en'

export function LandingPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-sm font-medium text-slate-500">{BRAND.name} · {BRAND.audience}</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight">{t.landing.headline}</h1>
      <p className="mt-4 text-lg text-slate-600">{t.landing.sub}</p>
      {/* Sprint 6: anonymous Free Tool (Turnstile + partial result + email gate) replaces this CTA. */}
      <Link to="/dashboard" className="mt-8 inline-block rounded-md bg-slate-900 px-5 py-2.5 text-white">
        {t.landing.cta}
      </Link>
    </div>
  )
}
