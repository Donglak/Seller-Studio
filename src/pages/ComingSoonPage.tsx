import { Navigate, useParams } from 'react-router'
import { getModule } from '@/core/modules/registry'
import { t } from '@/strings/en'

export function ComingSoonPage() {
  const { slug = '' } = useParams()
  const mod = getModule(slug)
  if (!mod) return <Navigate to="/dashboard" replace />

  // Unreleased modules show a preview + waitlist only — never pretend they work.
  return (
    <div className="max-w-xl space-y-3">
      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{t.comingSoon.badge}</span>
      <h1 className="text-2xl font-semibold">{mod.name}</h1>
      <p className="text-slate-600">{mod.summary}</p>
      <p className="text-sm text-slate-500">{t.comingSoon.body}</p>
      <button type="button" className="rounded-md border border-slate-300 px-4 py-2 text-sm" disabled>
        {t.comingSoon.cta}
      </button>
    </div>
  )
}
