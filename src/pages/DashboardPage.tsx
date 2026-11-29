import { useEffect } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/core/auth/AuthProvider'
import { useCreditBalance } from '@/core/credits/useCreditBalance'
import { useCurrentWorkspace, useProjects } from '@/core/workspace/useWorkspace'
import { trackOncePerSession } from '@/core/analytics/analytics'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

export function DashboardPage() {
  const { user } = useAuth()
  const credits = useCreditBalance()
  const workspace = useCurrentWorkspace()
  const projects = useProjects(workspace.data?.id, 'research')

  useEffect(() => {
    if (user) trackOncePerSession('dashboard_viewed', {}, user.id)
  }, [user])

  const hasResearch = (projects.data?.length ?? 0) > 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.dashboard.welcome}</h1>
        <p className="text-sm text-muted-foreground">
          {workspace.data?.name ?? '…'} · {user?.email}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>{t.dashboard.credits}</CardDescription>
            <CardTitle className="text-3xl" data-testid="credit-balance">
              {credits.isPending ? '…' : credits.isError ? '—' : credits.data}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t.dashboard.creditsHint}</span>
            <Link to="/credits" className="underline underline-offset-4">{t.dashboard.viewHistory}</Link>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardDescription>{t.dashboard.nextTitle}</CardDescription>
            <CardTitle className="text-base font-medium">{t.dashboard.nextFirstResearch}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm"><Link to="/apps/research">{t.dashboard.nextCta}</Link></Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.dashboard.recent}</CardTitle>
        </CardHeader>
        <CardContent>
          {!hasResearch ? (
            <p className="text-sm text-muted-foreground">{t.dashboard.noReports}</p>
          ) : (
            <ul className="divide-y">
              {projects.data!.map((p) => (
                <li key={p.id} className="flex justify-between py-2 text-sm">
                  <span>{p.title}</span>
                  <span className="text-muted-foreground">{new Date(p.updated_at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
