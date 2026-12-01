import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { RequireModule } from '@/core/entitlements/useEntitlements'
import { useCurrentWorkspace } from '@/core/workspace/useWorkspace'
import { useCreditBalance } from '@/core/credits/useCreditBalance'
import { UpgradePrompt } from '@/core/subscription/UpgradePrompt'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { FormMessage } from '@/pages/auth/AuthCard'
import { CATEGORIES, CREDIT_COST, MARKETS, trademarkWarnings, type Depth } from '@/modules/research/schema'
import { ResearchApiError, useAllowsDeep, useJob, useResearchHistory, useStartResearch } from '@/modules/research/api'
import { t } from '@/strings/en'

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function ResearchPage() {
  return (
    <RequireModule slug="research">
      <ResearchWorkspace />
    </RequireModule>
  )
}

function ResearchWorkspace() {
  const r = t.research
  const workspace = useCurrentWorkspace()
  const credits = useCreditBalance()
  const allowsDeep = useAllowsDeep()
  const start = useStartResearch()

  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<string>(CATEGORIES[0])
  const [market, setMarket] = useState<string>(MARKETS[0])
  const [audience, setAudience] = useState('')
  const [depth, setDepth] = useState<Depth>('lite')
  const [showData, setShowData] = useState(false)
  const [pasted, setPasted] = useState('')
  const [jobId, setJobId] = useState<string>()

  const warnings = useMemo(() => trademarkWarnings(`${keyword} ${audience}`), [keyword, audience])
  const cost = CREDIT_COST[depth]
  const notEnough = credits.data !== undefined && credits.data < cost

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!workspace.data || keyword.trim().length < 2) return
    start.mutate(
      {
        workspace_id: workspace.data.id,
        keyword: keyword.trim(),
        category,
        target_market: market,
        target_audience: audience.trim(),
        depth,
        pasted_data: pasted,
      },
      { onSuccess: (res) => setJobId(res.job_id) },
    )
  }

  return (
    <div className="grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">{r.title}</h1>
          <p className="text-sm text-muted-foreground">{r.sub}</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="keyword">{r.keyword}</Label>
                <Input id="keyword" value={keyword} maxLength={80} placeholder={r.keywordPlaceholder}
                  onChange={(e) => setKeyword(e.target.value)} required />
                {warnings.map((w) => (
                  <p key={w} className="text-xs text-amber-700">⚠ {w}</p>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="category">{r.category}</Label>
                  <select id="category" className={selectClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="market">{r.market}</Label>
                  <select id="market" className={selectClass} value={market} onChange={(e) => setMarket(e.target.value)}>
                    {MARKETS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="audience">{r.audience} <span className="text-muted-foreground">({r.optional})</span></Label>
                <Input id="audience" value={audience} maxLength={200} placeholder={r.audiencePlaceholder}
                  onChange={(e) => setAudience(e.target.value)} />
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{r.depth}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(['lite', 'deep'] as const).map((d) => {
                    const locked = d === 'deep' && !allowsDeep.data
                    return (
                      <label key={d} className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm ${depth === d ? 'border-primary' : ''} ${locked ? 'cursor-not-allowed opacity-60' : ''}`}>
                        <input type="radio" name="depth" value={d} checked={depth === d} disabled={locked}
                          onChange={() => setDepth(d)} className="mt-1" />
                        <span>
                          <span className="font-medium">{r.depths[d].name}</span>{' '}
                          <Badge variant="secondary">{CREDIT_COST[d]} {CREDIT_COST[d] === 1 ? r.credit : r.credits}</Badge>
                          <span className="block text-muted-foreground">{r.depths[d].desc}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {allowsDeep.isSuccess && !allowsDeep.data && <UpgradePrompt reason="deep_locked" compact />}
              </fieldset>

              <div className="space-y-2">
                <button type="button" className="text-sm underline underline-offset-4" onClick={() => setShowData((v) => !v)}>
                  {showData ? r.hideData : r.addData}
                </button>
                {showData && (
                  <>
                    <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={20_000} rows={6}
                      placeholder={r.dataPlaceholder}
                      className="w-full rounded-md border border-input bg-transparent p-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
                    <p className="text-xs text-muted-foreground">{r.dataHint}</p>
                  </>
                )}
              </div>

              {start.isError && (
                <FormMessage kind="error">
                  {start.error instanceof ResearchApiError ? start.error.message : r.genericError}
                </FormMessage>
              )}
              {notEnough && <FormMessage kind="error">{r.notEnough}</FormMessage>}
              {(notEnough || (start.error instanceof ResearchApiError && start.error.code === 'insufficient_credits')) && (
                <UpgradePrompt reason="out_of_credits" />
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={start.isPending || !workspace.data || keyword.trim().length < 2 || notEnough}>
                  {start.isPending ? r.starting : r.generate(cost)}
                </Button>
                <span className="text-xs text-muted-foreground">{r.balance(credits.data ?? 0)}</span>
              </div>
              <p className="text-xs text-muted-foreground">{t.disclaimer}</p>
            </form>
          </CardContent>
        </Card>

        {jobId && <JobStatusCard jobId={jobId} />}
      </div>

      <HistoryCard />
    </div>
  )
}

function JobStatusCard({ jobId }: { jobId: string }) {
  const r = t.research
  const job = useJob(jobId)
  const navigate = useNavigate()
  const status = job.data?.status ?? 'queued'

  return (
    <Card data-testid="job-status">
      <CardHeader>
        <CardDescription>{r.jobTitle}</CardDescription>
        <CardTitle className="text-base">{r.status[status]}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {(status === 'queued' || status === 'processing') && (
          <div className="h-1.5 w-full overflow-hidden rounded bg-muted">
            <div className="h-full w-1/3 animate-pulse rounded bg-primary" />
          </div>
        )}
        {status === 'failed' && <FormMessage kind="error">{job.data?.error_message ?? r.genericError}</FormMessage>}
        {status === 'completed' && job.data?.result_ref && (
          <Button onClick={() => navigate(`/apps/research/reports/${job.data!.result_ref}`)}>{r.openReport}</Button>
        )}
      </CardContent>
    </Card>
  )
}

function HistoryCard() {
  const r = t.research
  const history = useResearchHistory()
  return (
    <Card className="h-fit">
      <CardHeader><CardTitle className="text-base">{r.history}</CardTitle></CardHeader>
      <CardContent>
        {history.data?.length === 0 && <p className="text-sm text-muted-foreground">{r.noHistory}</p>}
        <ul className="divide-y">
          {history.data?.map((h) => (
            <li key={h.id}>
              <Link to={`/apps/research/reports/${h.id}`} className="flex items-center justify-between gap-2 py-2 text-sm hover:underline">
                <span className="truncate">{h.keyword}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {h.depth === 'deep' && <Badge variant="outline">Deep</Badge>}
                  <span className="tabular-nums text-muted-foreground">{h.score ?? '—'}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
