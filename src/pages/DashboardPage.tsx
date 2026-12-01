import { useEffect } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/core/auth/AuthProvider'
import { useCreditBalance } from '@/core/credits/useCreditBalance'
import { useCurrentWorkspace } from '@/core/workspace/useWorkspace'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { isLive, useSubscription } from '@/core/subscription/useSubscription'
import { UpgradePrompt } from '@/core/subscription/UpgradePrompt'
import { useResearchHistory, useSavedIdeas } from '@/modules/research/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

export function DashboardPage() {
  const { user } = useAuth()
  const credits = useCreditBalance()
  const workspace = useCurrentWorkspace()
  const history = useResearchHistory(5)
  const saved = useSavedIdeas(5)
  const subscription = useSubscription()
  const d = t.dashboard
  const lowOnFree = subscription.isSuccess && !isLive(subscription.data?.status) && credits.isSuccess && credits.data <= 1

  useEffect(() => {
    if (user) trackOncePerSession('dashboard_viewed', {}, user.id)
  }, [user])

  const reports = history.data ?? []
  const savedIdeas = saved.data ?? []
  // Suggested next step follows the seller's progress: research → save → create.
  const next =
    savedIdeas.length > 0
      ? { text: d.nextCreate, cta: d.nextCreateCta, to: `/apps/research/reports/${savedIdeas[0]!.report_id}` }
      : reports.length > 0
        ? { text: d.nextSave, cta: d.nextSaveCta, to: `/apps/research/reports/${reports[0]!.id}` }
        : { text: d.nextFirstResearch, cta: d.nextCta, to: '/apps/research' }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{d.welcome}</h1>
        <p className="text-sm text-muted-foreground">{workspace.data?.name ?? '…'} · {user?.email}</p>
      </div>

      {lowOnFree && <UpgradePrompt reason="low_credits" />}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>{d.credits}</CardDescription>
            <CardTitle className="text-3xl" data-testid="credit-balance">
              {credits.isPending ? '…' : credits.isError ? '—' : credits.data}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{d.creditsHint}</span>
            <Link to="/credits" className="underline underline-offset-4">{d.viewHistory}</Link>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardDescription>{d.nextTitle}</CardDescription>
            <CardTitle className="text-base font-medium">{next.text}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm"><Link to={next.to}>{next.cta}</Link></Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{d.recent}</CardTitle>
            <Link to="/apps/research" className="text-xs underline underline-offset-4">{d.newReport}</Link>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <p className="text-sm text-muted-foreground">{d.noReports}</p>
            ) : (
              <ul className="divide-y">
                {reports.map((h) => (
                  <li key={h.id}>
                    <Link to={`/apps/research/reports/${h.id}`} className="flex justify-between gap-2 py-2 text-sm hover:underline">
                      <span className="truncate">{h.keyword}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{h.score ?? '—'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{d.savedIdeas}</CardTitle></CardHeader>
          <CardContent>
            {savedIdeas.length === 0 ? (
              <p className="text-sm text-muted-foreground">{d.noSavedIdeas}</p>
            ) : (
              <ul className="divide-y" data-testid="saved-ideas">
                {savedIdeas.map((i) => (
                  <li key={i.id}>
                    <Link to={`/apps/research/reports/${i.report_id}`} className="block truncate py-2 text-sm hover:underline">{i.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
