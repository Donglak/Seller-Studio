import { RequireModule } from '@/core/entitlements/useEntitlements'
import { t } from '@/strings/en'

export function ResearchPage() {
  // Sprint 3: keyword/category/audience form -> POST research-generate -> ai_jobs (Realtime status).
  return (
    <RequireModule slug="research">
      <div className="max-w-2xl space-y-4">
        <h1 className="text-2xl font-semibold">Opportunity Finder</h1>
        <p className="text-muted-foreground">Enter a keyword to generate a Product Opportunity Report.</p>
        <p className="text-xs text-muted-foreground">{t.disclaimer}</p>
      </div>
    </RequireModule>
  )
}
