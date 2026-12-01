import { useEffect } from 'react'
import { Link } from 'react-router'
import { BRAND } from '@/config/brand'
import { legal, LEGAL_DRAFT, LEGAL_UPDATED } from '@/strings/legal'
import { t } from '@/strings/en'

export function LegalPage({ doc }: { doc: keyof typeof legal }) {
  const d = legal[doc]
  useEffect(() => { document.title = `${d.title} — ${BRAND.name}` }, [d.title])

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
      <Link to="/" className="text-sm font-semibold">{BRAND.name}</Link>
      {LEGAL_DRAFT && (
        <p role="note" className="mt-6 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{t.legal.draft}</p>
      )}
      <h1 className="mt-6 text-3xl font-bold">{d.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t.legal.updated(LEGAL_UPDATED)}</p>
      <p className="mt-6 leading-relaxed">{d.intro}</p>
      {d.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-lg font-semibold">{s.heading}</h2>
          {s.body.map((p) => <p key={p} className="mt-2 leading-relaxed text-muted-foreground">{p}</p>)}
        </section>
      ))}
      <nav className="mt-12 flex flex-wrap gap-4 border-t pt-6 text-sm" aria-label={t.legal.nav}>
        <Link to="/terms" className="underline underline-offset-4">{legal.terms.title}</Link>
        <Link to="/privacy" className="underline underline-offset-4">{legal.privacy.title}</Link>
        <Link to="/refunds" className="underline underline-offset-4">{legal.refunds.title}</Link>
        <Link to="/pricing" className="underline underline-offset-4">{t.nav.pricing}</Link>
      </nav>
    </div>
  )
}

export const TermsPage = () => <LegalPage doc="terms" />
export const PrivacyPage = () => <LegalPage doc="privacy" />
export const RefundsPage = () => <LegalPage doc="refunds" />
