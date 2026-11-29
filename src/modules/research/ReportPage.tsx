import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { BookmarkIcon, CheckIcon, CopyIcon } from 'lucide-react'
import { useAuth } from '@/core/auth/AuthProvider'
import { useWaitlist } from '@/core/modules/useWaitlist'
import { track } from '@/core/analytics/analytics'
import { useReport, useReportIdeas, useToggleSaveIdea, type IdeaData } from '@/modules/research/api'
import { ScoreWeights, type Provenance, type ScoreCriterion, type StoredReport } from '@/modules/research/schema'
import { copyText, toEtsyTags } from '@/modules/research/tags'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { t } from '@/strings/en'

const r = t.research

export function ReportPage() {
  const { reportId } = useParams()
  const q = useReport(reportId)

  if (q.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (q.isError || !q.data) return <p className="text-sm text-destructive">{r.reportNotFound}</p>

  const rep = q.data.report
  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <Link to="/apps/research" className="text-sm underline underline-offset-4">← {r.title}</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">{rep.meta.keyword}</h1>
            <p className="text-sm text-muted-foreground">
              {rep.meta.category} · {rep.meta.target_market} · {rep.meta.depth === 'deep' ? 'Deep' : 'Lite'} ·{' '}
              {new Date(rep.meta.generated_at).toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">{r.score}</div>
            <div className="text-3xl font-semibold tabular-nums" data-testid="report-score">
              {rep.meta.score}<span className="text-base text-muted-foreground">/100</span>
            </div>
          </div>
        </div>
      </div>

      {rep.meta.warnings.map((w) => (
        <p key={w} className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">⚠ {w}</p>
      ))}

      <Tabs defaultValue="overview">
        <TabsList className="w-full justify-start overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
          <TabsTrigger value="overview">{r.tabs.overview}</TabsTrigger>
          <TabsTrigger value="ideas">{r.tabs.ideas} ({rep.product_ideas.length})</TabsTrigger>
          <TabsTrigger value="keywords">{r.tabs.keywords}</TabsTrigger>
          <TabsTrigger value="competition">{r.tabs.competition}</TabsTrigger>
          <TabsTrigger value="validation">{r.tabs.validation}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 pt-2"><OverviewTab rep={rep} /></TabsContent>
        <TabsContent value="ideas" className="space-y-4 pt-2"><IdeasTab reportId={reportId!} /></TabsContent>
        <TabsContent value="keywords" className="space-y-4 pt-2"><KeywordsTab rep={rep} /></TabsContent>
        <TabsContent value="competition" className="space-y-4 pt-2"><CompetitionTab rep={rep} /></TabsContent>
        <TabsContent value="validation" className="space-y-4 pt-2"><ValidationTab rep={rep} /></TabsContent>
      </Tabs>

      <ProvenanceLegend />
      <p className="text-xs text-muted-foreground">{r.generatedBy(rep.meta.model, rep.meta.prompt_version)}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {aside}
      </CardHeader>
      <CardContent className="space-y-2 text-sm">{children}</CardContent>
    </Card>
  )
}

function Bullets({ items }: { items: string[] }) {
  return <ul className="list-disc space-y-1 pl-5">{items.map((x) => <li key={x}>{x}</li>)}</ul>
}

function OverviewTab({ rep }: { rep: StoredReport }) {
  return (
    <>
      <Section title={r.scoreBreakdown}>
        {(Object.keys(ScoreWeights) as ScoreCriterion[]).map((k) => {
          const c = rep.score_criteria[k]
          return (
            <div key={k} className="space-y-1 py-1">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{r.criteria[k]} <span className="font-normal text-muted-foreground">· {ScoreWeights[k] * 100}%</span></span>
                <span className="tabular-nums">{c.score}</span>
              </div>
              <div className="h-1.5 rounded bg-muted"><div className="h-full rounded bg-primary" style={{ width: `${c.score}%` }} /></div>
              <p className="text-muted-foreground">{c.rationale} <ProvenanceBadge p={c.provenance} /></p>
            </div>
          )
        })}
        <p className="pt-1 text-xs text-muted-foreground">{t.disclaimer}</p>
      </Section>

      <Section title={r.overview} aside={<ProvenanceBadge p={rep.market_overview.provenance} />}>
        <p>{rep.market_overview.summary}</p>
        {rep.market_overview.demand_signals.length > 0 && (
          <>
            <p className="pt-1 font-medium">{r.demandSignals}</p>
            <Bullets items={rep.market_overview.demand_signals} />
          </>
        )}
      </Section>

      <Section title={r.audienceTitle} aside={<ProvenanceBadge p={rep.target_audience.provenance} />}>
        <div className="grid gap-3 sm:grid-cols-2">
          {rep.target_audience.segments.map((s) => (
            <div key={s.name} className="rounded-md border p-3">
              <div className="font-medium">{s.name}</div>
              <p className="text-muted-foreground">{s.description}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={r.painPoints}><Bullets items={rep.customer_pain_points} /></Section>

      {rep.risks.length > 0 && (
        <Section title={r.risks}>
          <ul className="space-y-2">
            {rep.risks.map((x) => (
              <li key={x.note} className="flex gap-2">
                <Badge variant="outline" className="h-fit shrink-0 capitalize">{x.type}</Badge>
                <span>{x.note}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

function IdeasTab({ reportId }: { reportId: string }) {
  const ideas = useReportIdeas(reportId)
  const toggle = useToggleSaveIdea(reportId)
  if (ideas.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  return (
    <>
      {ideas.data?.map((row) => (
        <IdeaCard key={row.id} idea={row.idea} saved={row.is_saved}
          onToggleSave={() => toggle.mutate({ id: row.id, saved: !row.is_saved })} saving={toggle.isPending} />
      ))}
    </>
  )
}

function IdeaCard({ idea, saved, onToggleSave, saving }: { idea: IdeaData; saved: boolean; onToggleSave: () => void; saving: boolean }) {
  const { tags, skipped } = toEtsyTags([idea.primary_keyword, ...idea.keywords])
  return (
    <Card data-testid="idea-card">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">{idea.title}</CardTitle>
            <CardDescription className="pt-1">
              <Badge variant="outline" className="mr-2 capitalize">{idea.difficulty}</Badge>
              ~{idea.estimated_production_hours}h · {idea.format}
            </CardDescription>
          </div>
          <Button variant={saved ? 'secondary' : 'outline'} size="sm" onClick={onToggleSave} disabled={saving}
            aria-pressed={saved}>
            <BookmarkIcon className={saved ? 'fill-current' : ''} /> {saved ? r.saved : r.save}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>{idea.description}</p>
        <p><span className="font-medium">{r.buyer}:</span> <span className="text-muted-foreground">{idea.target_buyer}</span></p>
        <p><span className="font-medium">{r.angle}:</span> <span className="text-muted-foreground">{idea.differentiation}</span></p>
        <div className="flex flex-wrap items-center gap-1 pt-1">
          {tags.map((k) => <Badge key={k} variant="secondary">{k}</Badge>)}
          {skipped.map((k) => (
            <Badge key={k} variant="outline" className="border-dashed text-muted-foreground" title={r.tagTooLong}>{k}</Badge>
          ))}
          {tags.length > 0 && <CopyButton text={tags.join(', ')} label={r.copyTags(tags.length)} />}
        </div>
        {skipped.length > 0 && <p className="text-xs text-muted-foreground">{r.tagsSkipped(skipped.length)}</p>}
        <div className="pt-2"><CreateProductButton title={idea.title} /></div>
      </CardContent>
    </Card>
  )
}

function KeywordsTab({ rep }: { rep: StoredReport }) {
  const all = toEtsyTags(rep.keyword_clusters.flatMap((c) => c.keywords))
  return (
    <>
      <p className="text-sm text-muted-foreground">{r.keywordsNote}</p>
      {rep.keyword_clusters.map((c) => (
        <Section key={c.theme} title={c.theme}
          aside={<span className="flex items-center gap-1"><Badge variant="outline">{r.intent[c.intent]}</Badge><ProvenanceBadge p={c.provenance} /></span>}>
          <div className="flex flex-wrap items-center gap-1">
            {c.keywords.map((k) => <Badge key={k} variant="secondary">{k}</Badge>)}
            <CopyButton text={c.keywords.join(', ')} label={r.copy} />
          </div>
        </Section>
      ))}
      {all.tags.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <CopyButton text={all.tags.join(', ')} label={r.copyTags(all.tags.length)} />
          <span className="text-muted-foreground">{r.etsyTagRule}</span>
        </div>
      )}
    </>
  )
}

function CompetitionTab({ rep }: { rep: StoredReport }) {
  const c = rep.competitor_analysis
  return (
    <>
      <Section title={r.competition} aside={<ProvenanceBadge p={c.provenance} />}>
        <p><span className="font-medium">{r.saturation}:</span> <Badge variant="outline" className="capitalize">{r.saturationLabels[c.saturation]}</Badge></p>
        <p>{c.summary}</p>
        {rep.meta.data_sources.length === 0 && <p className="text-xs text-muted-foreground">{r.noDataHint}</p>}
      </Section>
      <Section title={r.differentiation}><Bullets items={rep.differentiation} /></Section>
    </>
  )
}

function ValidationTab({ rep }: { rep: StoredReport }) {
  const [done, setDone] = useState<Set<number>>(new Set())
  const toggle = (i: number) => setDone((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  return (
    <>
      <Section title={r.checklist} aside={<span className="text-xs text-muted-foreground">{done.size}/{rep.validation_checklist.length}</span>}>
        <ul className="space-y-2">
          {rep.validation_checklist.map((item, i) => (
            <li key={item}>
              <label className="flex cursor-pointer gap-2">
                <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} className="mt-0.5" />
                <span className={done.has(i) ? 'text-muted-foreground line-through' : ''}>{item}</span>
              </label>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={r.nextSteps}>
        <ol className="list-decimal space-y-1 pl-5">{rep.recommended_next_steps.map((x) => <li key={x}>{x}</li>)}</ol>
      </Section>
    </>
  )
}

// ---------------------------------------------------------------------------
function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button variant="ghost" size="xs" onClick={async () => {
      if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1500) }
    }}>
      {copied ? <CheckIcon /> : <CopyIcon />} {copied ? r.copied : label}
    </Button>
  )
}

/** App 02 is not live yet: the CTA records intent and joins its waitlist (never fakes the feature). */
function CreateProductButton({ title }: { title: string }) {
  const { user } = useAuth()
  const { joined, join } = useWaitlist('product-factory')
  if (joined) return <p className="text-sm text-emerald-700">✓ {r.createProductJoined}</p>
  return (
    <Button size="sm" disabled={join.isPending} onClick={() => {
      void track('create_product_clicked', { idea: title.slice(0, 80) }, user?.id)
      join.mutate()
    }}>
      {r.createProduct}
    </Button>
  )
}

function ProvenanceBadge({ p }: { p: Provenance }) {
  const tone: Record<Provenance, string> = {
    verified: 'border-emerald-300 text-emerald-800',
    estimated: '',
    AI_generated: 'border-violet-300 text-violet-800',
    unavailable: 'border-dashed text-muted-foreground',
  }
  return <Badge variant="outline" className={`ml-1 align-middle text-[10px] ${tone[p]}`} title={r.provenanceHelp[p]}>{r.provenance[p]}</Badge>
}

function ProvenanceLegend() {
  return (
    <div className="rounded-md border p-3 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">{r.legend}:</span>{' '}
      {(['verified', 'estimated', 'AI_generated', 'unavailable'] as const).map((p) => (
        <span key={p} className="mr-3 inline-block"><ProvenanceBadge p={p} /> {r.provenanceHelp[p]}</span>
      ))}
    </div>
  )
}
