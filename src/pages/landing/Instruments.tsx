import type { CSSProperties } from 'react'
import { t } from '@/strings/en'

const criteriaLabels = t.research.criteria as Record<string, string>

/** Radial score gauge (0–100). Draws once on mount; static with reduced motion. */
export function ScoreGauge({ score, size = 132, dark = true }: { score: number; size?: number; dark?: boolean }) {
  const r = 52
  const len = 2 * Math.PI * r
  const shown = Math.max(0, Math.min(100, score))
  const style = { '--len': `${len}`, '--to': `${len * (1 - shown / 100)}` } as CSSProperties
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" stroke={dark ? 'var(--line)' : 'var(--rule)'} />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke="var(--signal)"
          className="gauge-arc" style={style} />
      </svg>
      <span className="num absolute inset-0 flex items-center justify-center text-4xl font-bold">{Math.round(shown)}</span>
    </div>
  )
}

export interface Criterion { key: string; score: number; weight: number; provenance?: string }

/** Six weighted criteria as horizontal bars. "unavailable" criteria are shown as no data, not as a score. */
export function CriteriaBars({ criteria, dark = true, noDataLabel }: { criteria: readonly Criterion[]; dark?: boolean; noDataLabel: string }) {
  return (
    <ul className="space-y-2.5">
      {criteria.map((c, i) => {
        const missing = c.provenance === 'unavailable'
        return (
          <li key={c.key}>
            <div className={`flex items-baseline justify-between gap-3 text-xs ${dark ? 'text-[var(--on-night-dim)]' : 'text-[var(--slate)]'}`}>
              <span>{criteriaLabels[c.key] ?? c.key} <span className="opacity-70">{Math.round(c.weight * 100)}%</span></span>
              <span className="num font-semibold">{missing ? noDataLabel : c.score}</span>
            </div>
            <div className={`mt-1 h-1.5 overflow-hidden rounded-full ${dark ? 'bg-[var(--line)]' : 'bg-[var(--rule)]'}`}>
              {!missing && (
                <div className="bar-fill h-full rounded-full"
                  style={{ width: `${c.score}%`, background: dark ? 'var(--signal)' : 'var(--cobalt)', '--i': i } as CSSProperties} />
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
