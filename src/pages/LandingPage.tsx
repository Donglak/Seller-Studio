import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { BadgeCheckIcon, BanIcon, CheckIcon, MinusIcon, PlusIcon, RotateCcwIcon, ShieldCheckIcon } from 'lucide-react'
import '@fontsource-variable/sora'
import '@/pages/landing/landing.css'
import { BRAND } from '@/config/brand'
import { MODULES } from '@/core/modules/registry'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { useAuth } from '@/core/auth/AuthProvider'
import { FreeTool, type FreeToolHandle } from '@/pages/landing/FreeTool'
import { SampleReport } from '@/pages/landing/SampleReport'
import { t } from '@/strings/en'

const l = t.landing
const TRUST_ICONS = [ShieldCheckIcon, BanIcon, BadgeCheckIcon, RotateCcwIcon]

export function LandingPage() {
  const { user } = useAuth()
  const tool = useRef<FreeToolHandle>(null)
  const consoleRef = useRef<HTMLDivElement>(null)
  const [consoleVisible, setConsoleVisible] = useState(true)

  useEffect(() => { trackOncePerSession('landing_page_view', {}, user?.id) }, [user?.id])

  // Mobile sticky CTA appears once the scan console is off-screen.
  useEffect(() => {
    const el = consoleRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setConsoleVisible(e?.isIntersecting ?? true), { threshold: 0.1 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const goToTool = (keyword?: string, category?: string) => {
    consoleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    tool.current?.preset(keyword, category)
  }

  return (
    <div className="landing min-h-screen">
      <div className="night">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="display text-lg font-bold">{BRAND.name}</Link>
          <nav className="flex items-center gap-5 text-sm font-medium text-[var(--on-night-dim)]">
            <Link to="/pricing" className="hover:text-[var(--on-night)]">{l.pricing}</Link>
            {user
              ? <Link to="/dashboard" className="hover:text-[var(--on-night)]">{t.nav.dashboard}</Link>
              : <Link to="/login" className="hover:text-[var(--on-night)]">{l.login}</Link>}
          </nav>
        </header>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-14 lg:pb-28 lg:pt-16">
          <div className="lg:sticky lg:top-8 lg:pt-8">
            <h1 className="display text-[2.5rem] font-bold leading-[1.05] sm:text-[3.4rem]">{l.headline}</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--on-night-dim)]">{l.sub}</p>
            <div className="mt-8">
              <p className="text-sm text-[var(--on-night-dim)]">{l.examplesLabel}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {l.examples.map((e) => (
                  <li key={e.keyword}>
                    <button type="button" className="chip" onClick={() => goToTool(e.keyword, e.category)}>{e.keyword}</button>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-8 text-sm text-[var(--on-night-dim)]">{BRAND.audience}</p>
          </div>
          <div ref={consoleRef} aria-labelledby="free-tool-title">
            <h2 id="free-tool-title" className="sr-only">{t.freeTool.title}</h2>
            <FreeTool ref={tool} />
          </div>
        </section>
      </div>

      <main>
        <section className="border-b border-[var(--rule)] bg-white">
          <ul className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {l.trust.map((item, i) => {
              const Icon = TRUST_ICONS[i] ?? ShieldCheckIcon
              return (
                <li key={item.title} className="flex gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-[var(--cobalt)]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-[var(--slate)]">{item.body}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="display text-3xl font-bold">{l.howTitle}</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {l.how.map((step, i) => (
              <li key={step.title} className="max-w-sm">
                <span className="num flex size-9 items-center justify-center rounded-full bg-[var(--night)] text-sm font-bold text-[var(--signal)]" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-[var(--slate)]">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:items-center">
            <div>
              <h2 className="display text-3xl font-bold">{l.sampleTitle}</h2>
              <p className="mt-4 max-w-md leading-relaxed text-[var(--slate)]">{l.sampleSub}</p>
            </div>
            <SampleReport />
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
          <h2 className="display text-3xl font-bold">{l.compareTitle}</h2>
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--rule)] bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left">
                  <th scope="col" className="px-4 py-3 font-medium text-[var(--slate)]"><span className="sr-only">Feature</span></th>
                  <th scope="col" className="w-28 px-4 py-3 text-center font-semibold sm:w-36">{l.compareFree}</th>
                  <th scope="col" className="w-28 bg-[var(--night)] px-4 py-3 text-center font-semibold text-[var(--on-night)] sm:w-36">{l.compareFull}</th>
                </tr>
              </thead>
              <tbody>
                {l.compareRows.map((row) => (
                  <tr key={row.label} className="border-b border-[var(--rule)] last:border-0">
                    <th scope="row" className="px-4 py-3 text-left font-normal">{row.label}</th>
                    <td className="px-4 py-3 text-center"><Cell value={row.free} /></td>
                    <td className="bg-[var(--mist)] px-4 py-3 text-center"><Cell value={row.full} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn-cobalt mt-8" onClick={() => goToTool()}>{l.compareCta}</button>
        </section>

        <section className="bg-white">
          <div className="mx-auto grid max-w-6xl gap-14 px-5 py-20 sm:px-8 md:grid-cols-2">
            <div>
              <h2 className="display text-3xl font-bold">{l.appsTitle}</h2>
              <p className="mt-3 max-w-md leading-relaxed text-[var(--slate)]">{l.appsSub}</p>
              <ul className="mt-6 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {MODULES.map((m) => (
                  <li key={m.slug} className="flex items-center justify-between gap-4 py-3">
                    <span className={m.status === 'active' ? 'font-semibold' : ''}>{m.name}</span>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${m.status === 'active' ? 'bg-[var(--signal)]/15 text-[#0f766e]' : 'bg-[var(--mist)] text-[var(--slate)]'}`}>
                      {m.status === 'active' ? l.live : l.soon}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="display text-3xl font-bold">{l.priceTitle}</h2>
              <p className="mt-4 leading-relaxed">{l.priceFree}</p>
              <p className="mt-2 leading-relaxed">{l.pricePaid}</p>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <Link to="/register" className="btn-cobalt inline-block">{l.cta}</Link>
                <Link to="/pricing" className="font-medium underline underline-offset-4">{l.seePricing}</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
          <h2 className="display text-3xl font-bold">{l.faqTitle}</h2>
          <div className="mt-8 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {l.faq.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex items-center justify-between gap-4 font-medium">
                  {item.q}
                  <PlusIcon className="faq-icon size-5 shrink-0 text-[var(--cobalt)] transition-transform" aria-hidden="true" />
                </summary>
                <p className="mt-3 leading-relaxed text-[var(--slate)]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="night pb-24 md:pb-0">
        <div className="mx-auto max-w-6xl px-5 py-10 text-sm text-[var(--on-night-dim)] sm:px-8">
          <p className="display text-base font-bold text-[var(--on-night)]">{BRAND.name}</p>
          <p className="mt-3 max-w-2xl">{l.disclaimer}</p>
          <nav className="mt-5 flex flex-wrap gap-x-5 gap-y-2" aria-label={t.legal.nav}>
            <Link to="/terms" className="underline underline-offset-4 hover:text-[var(--on-night)]">{t.legal.terms}</Link>
            <Link to="/privacy" className="underline underline-offset-4 hover:text-[var(--on-night)]">{t.legal.privacy}</Link>
            <Link to="/refunds" className="underline underline-offset-4 hover:text-[var(--on-night)]">{t.legal.refunds}</Link>
            <Link to="/pricing" className="underline underline-offset-4 hover:text-[var(--on-night)]">{l.pricing}</Link>
          </nav>
          <p className="mt-5">© {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </footer>

      {!consoleVisible && (
        <div className="sticky-cta fixed inset-x-0 bottom-0 z-40 border-t border-[var(--rule)] bg-white p-3 md:hidden">
          <button type="button" className="btn-cobalt w-full" onClick={() => goToTool()}>{l.stickyCta}</button>
        </div>
      )}
    </div>
  )
}

function Cell({ value }: { value: boolean | string }) {
  if (typeof value === 'string') return <span className="text-xs font-medium sm:text-sm">{value}</span>
  return value
    ? <CheckIcon className="mx-auto size-5 text-[var(--cobalt)]" aria-label="Included" />
    : <MinusIcon className="mx-auto size-5 text-[var(--rule)]" aria-label="Not included" />
}
