import { Link, useParams } from 'react-router'
import { useReport } from '@/modules/research/api'
import { ScoreWeights, type Provenance, type ScoreCriterion } from '@/modules/research/schema'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

// Sprint 3: essential report view. Sprint 4 turns this into the tabbed result UI.
export function ReportPage() {
  const { reportId } = useParams()
  const q = useReport(reportId)
  const r = t.research

  if (q.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (q.isError || !q.data) return <p className="text-sm text-destructive">{r.reportNotFound}</p>

  const rep = q.data.report
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link to="/apps/research" className="text-sm underline underline-offset-4">← {r.title}</Link>
        <h1 className="mt-2 text-2xl font-semibold">{rep.meta.keyword}</h1>
        <p className="text-sm text-muted-foreground">
          {rep.meta.category} · {rep.meta.target_market} · {rep.meta.depth === 'deep' ? 'Deep' : 'Lite'} ·{' '}
          {new Date(rep.meta.generated_at).toLocaleString()}
        </p>
      </div>

      {rep.meta.warnings.map((w) => (
        <p key={w} className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">⚠ {w}</p>
      ))}

      <Card>
        <CardHeader>
          <CardDescription>{r.score}</CardDescription>
          <CardTitle className="text-4xl tabular-nums">{rep.meta.score}<span className="text-base text-muted-foreground">/100</span></CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {(Object.keys(ScoreWeights) as ScoreCriterion[]).map((k) => {
            const c = rep.score_criteria[k]
            return (
              <div key={k} className="grid grid-cols-[1fr_auto] gap-x-4">
                <span className="font-medium">{r.criteria[k]} <span className="text-muted-foreground">({ScoreWeights[k] * 100}%)</span></span>
                <span className="tabular-nums">{c.score}</span>
                <span className="col-span-2 text-muted-foreground">{c.rationale} <ProvenanceBadge p={c.provenance} /></span>
              </div>
            )
          })}
          <p className="pt-2 text-xs text-muted-foreground">{t.disclaimer}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{r.ideas}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {rep.product_ideas.map((i) => (
            <div key={i.title} className="space-y-1 border-b pb-4 last:border-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{i.title}</span>
                <Badge variant="outline">{i.difficulty}</Badge>
                <span className="text-xs text-muted-foreground">~{i.estimated_production_hours}h · {i.format}</span>
              </div>
              <p className="text-sm">{i.description}</p>
              <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{r.buyer}:</span> {i.target_buyer}</p>
              <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{r.angle}:</span> {i.differentiation}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {i.keywords.map((k) => <Badge key={k} variant="secondary">{k}</Badge>)}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{r.overview}</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{rep.market_overview.summary} <ProvenanceBadge p={rep.market_overview.provenance} /></p>
          <p className="text-muted-foreground">{rep.competitor_analysis.summary} <ProvenanceBadge p={rep.competitor_analysis.provenance} /></p>
          {rep.risks.length > 0 && (
            <ul className="list-disc pl-5 text-amber-800">{rep.risks.map((x) => <li key={x.note}>{x.note}</li>)}</ul>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{r.generatedBy(rep.meta.model, rep.meta.prompt_version)}</p>
    </div>
  )
}

function ProvenanceBadge({ p }: { p: Provenance }) {
  return <Badge variant="outline" className="ml-1 align-middle text-[10px]">{t.research.provenance[p]}</Badge>
}
