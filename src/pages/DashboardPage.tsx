import { useAuth } from '@/core/auth/AuthProvider'
import { useCreditBalance } from '@/core/credits/useCreditBalance'
import { t } from '@/strings/en'

export function DashboardPage() {
  const { user } = useAuth()
  const credits = useCreditBalance()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.dashboard.welcome}</h1>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-lg border bg-card p-4">
          <h2 className="text-sm text-muted-foreground">{t.dashboard.credits}</h2>
          <p className="mt-1 text-2xl font-semibold" data-testid="credit-balance">
            {credits.isPending ? '…' : credits.isError ? '—' : credits.data}
          </p>
          <p className="text-xs text-muted-foreground">{t.dashboard.creditsHint}</p>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="text-sm text-muted-foreground">{t.dashboard.recent}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.dashboard.noReports}</p>
        </section>
      </div>
    </div>
  )
}
