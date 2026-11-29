import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/app/providers/Providers'
import { initAnalytics } from '@/core/analytics/analytics'
import { initSentry } from '@/core/observability/sentry'
import { ErrorBoundary } from '@/core/observability/ErrorBoundary'
import './index.css'

initSentry()
initAnalytics()

function CrashFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-lg font-semibold">Something went wrong.</h1>
      <p className="text-sm text-muted-foreground">Please reload the page. The error has been reported.</p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={<CrashFallback />}>
      <Providers />
    </ErrorBoundary>
  </StrictMode>,
)
