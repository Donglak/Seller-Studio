import { useEffect } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/core/auth/AuthProvider'
import { track, trackOncePerSession } from '@/core/analytics/analytics'
import { Button } from '@/components/ui/button'
import { t } from '@/strings/en'

export type UpgradeReason = 'low_credits' | 'deep_locked' | 'out_of_credits'

/** Rule-based upgrade nudge (R1.0 rules: low balance on Free, Deep locked, out of credits). */
export function UpgradePrompt({ reason, compact = false }: { reason: UpgradeReason; compact?: boolean }) {
  const { user } = useAuth()
  useEffect(() => { trackOncePerSession('upgrade_prompt_viewed', { reason }, user?.id) }, [reason, user?.id])
  const copy = t.upgrade[reason]
  const onClick = () => { void track('upgrade_prompt_clicked', { reason }, user?.id) }

  if (compact) {
    return (
      <p className="text-sm text-muted-foreground">
        {copy.body}{' '}
        <Link to="/pricing" onClick={onClick} className="font-medium text-foreground underline underline-offset-4">{t.upgrade.cta}</Link>
      </p>
    )
  }
  return (
    <div role="note" className="flex flex-col gap-3 rounded-lg border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{copy.title}</p>
        <p className="text-sm text-muted-foreground">{copy.body}</p>
      </div>
      <Button asChild size="sm" className="shrink-0"><Link to="/pricing" onClick={onClick}>{t.upgrade.cta}</Link></Button>
    </div>
  )
}
