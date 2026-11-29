import { Navigate, useParams } from 'react-router'
import { getModule } from '@/core/modules/registry'
import { useWaitlist } from '@/core/modules/useWaitlist'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

export function ComingSoonPage() {
  const { slug = '' } = useParams()
  const mod = getModule(slug)
  if (!mod || mod.status === 'active') return <Navigate to="/dashboard" replace />
  return <ComingSoon slug={mod.slug} name={mod.name} summary={mod.summary} />
}

// Unreleased modules show a preview + waitlist only — never pretend they work.
function ComingSoon({ slug, name, summary }: { slug: string; name: string; summary: string }) {
  const { joined, loading, join } = useWaitlist(slug)
  return (
    <div className="max-w-xl space-y-3">
      <Badge variant="outline">{t.comingSoon.badge}</Badge>
      <h1 className="text-2xl font-semibold">{name}</h1>
      <p className="text-muted-foreground">{summary}</p>
      <p className="text-sm text-muted-foreground">{t.comingSoon.body}</p>
      {joined ? (
        <FormMessage kind="success">✓ {t.comingSoon.joined}</FormMessage>
      ) : (
        <Button onClick={() => join.mutate()} disabled={loading || join.isPending}>{t.comingSoon.cta}</Button>
      )}
      {join.isError && <FormMessage kind="error">{t.comingSoon.error}</FormMessage>}
    </div>
  )
}
