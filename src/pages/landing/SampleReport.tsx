import { CheckIcon } from 'lucide-react'
import { t } from '@/strings/en'
import { CriteriaBars, ScoreGauge } from './Instruments'

const s = t.landing.sample

/** Static, clearly-labelled sample of a full report (illustrative data, not a real result). */
export function SampleReport() {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--rule)] bg-white shadow-[0_24px_60px_-36px_rgba(14,26,58,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] px-5 py-3">
        <div className="min-w-0">
          <p className="display truncate font-semibold">{s.keyword}</p>
          <p className="text-xs text-[var(--slate)]">{s.meta}</p>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">{t.landing.sampleBadge}</span>
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-2">
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <ScoreGauge score={s.score} size={104} dark={false} />
            <p className="text-sm text-[var(--slate)]">{t.freeTool.scoreNote}</p>
          </div>
          <CriteriaBars criteria={s.criteria} dark={false} noDataLabel={t.freeTool.noData} />
        </div>
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold">{s.ideasTitle}</p>
            <ul className="mt-2 space-y-2">
              {s.ideas.map((i) => (
                <li key={i.title} className="rounded-lg border border-[var(--rule)] px-3 py-2">
                  <p className="text-sm font-medium">{i.title}</p>
                  <p className="text-xs text-[var(--slate)]">{i.note}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{s.keywordsTitle}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {s.keywords.map((k) => <li key={k} className="rounded-full bg-[var(--mist)] px-2.5 py-1 text-xs">{k}</li>)}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{s.checklistTitle}</p>
            <ul className="mt-2 space-y-1.5">
              {s.checklist.map((c) => (
                <li key={c} className="flex items-start gap-2 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-[var(--cobalt)]" aria-hidden="true" />{c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </figure>
  )
}
