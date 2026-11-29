import { t } from '@/strings/en'

export function DashboardPage() {
  // Sprint 2: wire credits (credit_wallets) and recent reports (research_reports) via TanStack Query.
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t.dashboard.welcome}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm text-slate-500">{t.dashboard.credits}</h2>
          <p className="mt-1 text-2xl font-semibold">—</p>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm text-slate-500">{t.dashboard.recent}</h2>
          <p className="mt-1 text-sm text-slate-400">No reports yet.</p>
        </section>
      </div>
    </div>
  )
}
