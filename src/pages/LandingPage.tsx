import { useEffect } from 'react'
import { Link } from 'react-router'
import '@fontsource-variable/bricolage-grotesque'
import '@/pages/landing/landing.css'
import { BRAND } from '@/config/brand'
import { MODULES } from '@/core/modules/registry'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { useAuth } from '@/core/auth/AuthProvider'
import { FreeTool } from '@/pages/landing/FreeTool'
import { t } from '@/strings/en'

const l = t.landing

export function LandingPage() {
  const { user } = useAuth()
  useEffect(() => { trackOncePerSession('landing_page_view', {}, user?.id) }, [user?.id])

  return (
    <div className="landing min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="display text-lg font-bold">{BRAND.name}</Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <Link to="/pricing" className="hover:underline underline-offset-4">{l.pricing}</Link>
          {user
            ? <Link to="/dashboard" className="hover:underline underline-offset-4">{t.nav.dashboard}</Link>
            : <Link to="/login" className="hover:underline underline-offset-4">{l.login}</Link>}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-14 lg:pt-14">
          <div className="lg:pt-6">
            <h1 className="display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl">{l.headline}</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-[var(--pencil)]">{l.sub}</p>
            <p className="mt-6 text-sm text-[var(--pencil)]">{BRAND.audience}</p>
          </div>
          <div className="sheet p-6 sm:p-9" aria-labelledby="free-tool-title">
            <h2 id="free-tool-title" className="sr-only">{t.freeTool.title}</h2>
            <FreeTool />
          </div>
        </section>

        <section className="bg-[var(--paper)]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <h2 className="display text-3xl font-bold">{l.howTitle}</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {l.how.map((step, i) => (
                <li key={step.title} className="max-w-sm">
                  <span className="display text-4xl font-bold text-[var(--dot)]" aria-hidden="true">{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1 leading-relaxed text-[var(--pencil)]">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="display text-3xl font-bold">{l.appsTitle}</h2>
            <p className="mt-3 max-w-md leading-relaxed text-[var(--pencil)]">{l.appsSub}</p>
            <ul className="mt-6 divide-y divide-[var(--dot)] border-y border-[var(--dot)]">
              {MODULES.map((m) => (
                <li key={m.slug} className="flex items-center justify-between gap-4 py-3">
                  <span className={m.status === 'active' ? 'font-semibold' : ''}>{m.name}</span>
                  <span className={`shrink-0 text-sm ${m.status === 'active' ? 'font-medium text-[var(--leaf)]' : 'text-[var(--pencil)]'}`}>
                    {m.status === 'active' ? l.live : l.soon}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:pt-1">
            <h2 className="display text-3xl font-bold">{l.priceTitle}</h2>
            <p className="mt-4 leading-relaxed">{l.priceFree}</p>
            <p className="mt-2 leading-relaxed">{l.pricePaid}</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link to="/register" className="ink-button inline-block">{l.cta}</Link>
              <Link to="/pricing" className="inline-block py-3 font-medium underline underline-offset-4">{l.seePricing}</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--dot)]">
        <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-[var(--pencil)] sm:px-8">
          <p className="max-w-2xl">{l.disclaimer}</p>
          <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-label={t.legal.nav}>
            <Link to="/terms" className="underline underline-offset-4">{t.legal.terms}</Link>
            <Link to="/privacy" className="underline underline-offset-4">{t.legal.privacy}</Link>
            <Link to="/refunds" className="underline underline-offset-4">{t.legal.refunds}</Link>
            <Link to="/pricing" className="underline underline-offset-4">{l.pricing}</Link>
          </nav>
          <p className="mt-4">© {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </footer>
    </div>
  )
}
