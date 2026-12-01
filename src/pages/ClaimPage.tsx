import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { PENDING_CLAIM_KEY } from '@/pages/landing/freeToolApi'
import { t } from '@/strings/en'

/** Magic-link landing for the Free Tool: saves the anonymous report into the user's workspace. */
export function ClaimPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const token = params.get('token') ?? localStorage.getItem(PENDING_CLAIM_KEY)
  const [error, setError] = useState<string | null>(token ? null : t.claim.none)
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    void (async () => {
      const { data, error: err } = await supabase.functions.invoke<{ report_id: string }>('claim-report', { body: { claim_token: token } })
      if (err || !data) {
        let message: string = t.claim.failed
        if (err instanceof FunctionsHttpError) {
          const payload = (await err.context.json().catch(() => null)) as { error?: { message?: string } } | null
          message = payload?.error?.message ?? message
        }
        localStorage.removeItem(PENDING_CLAIM_KEY)
        setError(message)
        return
      }
      localStorage.removeItem(PENDING_CLAIM_KEY)
      void qc.invalidateQueries({ queryKey: ['research'] })
      navigate(`/apps/research/reports/${data.report_id}`, { replace: true })
    })()
  }, [token, navigate, qc])

  return (
    <div className="max-w-xl space-y-4">
      {error ? (
        <>
          <p role="alert" className="text-destructive">{error}</p>
          <Button asChild><Link to="/dashboard">{t.claim.toDashboard}</Link></Button>
        </>
      ) : (
        <p role="status" className="text-muted-foreground">{t.claim.working}</p>
      )}
    </div>
  )
}
