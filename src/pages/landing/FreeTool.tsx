import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ChevronRightIcon, LockIcon } from 'lucide-react'
import { CATEGORIES, MARKETS } from '@shared/research/report'
import type { FreeToolResponse } from '@shared/funnel/freeTool'
import { t } from '@/strings/en'
import { FreeToolError, useEmailGate, useRunFreeTool } from './freeToolApi'
import { Turnstile, type TurnstileHandle } from './Turnstile'
import { CriteriaBars, ScoreGauge } from './Instruments'

const f = t.freeTool

export interface FreeToolHandle {
  /** Fill the form from an example chip (or the sticky CTA) and focus the keyword. */
  preset(keyword?: string, category?: string): void
}

/** The hero console: command bar → scanning → instrument read-out + email gate → "check your inbox". */
export const FreeTool = forwardRef<FreeToolHandle>(function FreeTool(_, ref) {
  const run = useRunFreeTool()
  const [result, setResult] = useState<FreeToolResponse | null>(null)
  const form = useRef<FreeToolHandle>(null)

  useImperativeHandle(ref, () => ({
    preset: (keyword, category) => {
      if (result) { setResult(null); run.reset() }
      // Wait for the form to mount if we were showing a result.
      requestAnimationFrame(() => form.current?.preset(keyword, category))
    },
  }), [result, run])

  return (
    <div className="console p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between text-xs text-[var(--on-night-dim)]">
        <span className="font-medium text-[var(--on-night)]">{f.scanTitle}</span>
        <span className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${run.isPending ? 'animate-pulse bg-[var(--signal)]' : result ? 'bg-[var(--signal)]' : 'bg-[var(--line)]'}`} aria-hidden="true" />
          {run.isPending ? f.running : result ? f.scanDone : f.scanIdle}
        </span>
      </div>
      {result
        ? <Readout result={result} onReset={() => { setResult(null); run.reset() }} />
        : <RunForm ref={form} run={run} onDone={setResult} />}
    </div>
  )
})

const RunForm = forwardRef<FreeToolHandle, { run: ReturnType<typeof useRunFreeTool>; onDone: (r: FreeToolResponse) => void }>(
  function RunForm({ run, onDone }, ref) {
    const [keyword, setKeyword] = useState('')
    const [category, setCategory] = useState<string>('Other')
    const [market, setMarket] = useState<string>('US')
    const [token, setToken] = useState<string | null>(null)
    const turnstile = useRef<TurnstileHandle>(null)
    const input = useRef<HTMLInputElement>(null)

    useImperativeHandle(ref, () => ({
      preset: (k, c) => {
        if (k) setKeyword(k)
        if (c) setCategory(c)
        input.current?.focus()
      },
    }), [])

    const submit = (e: FormEvent) => {
      e.preventDefault()
      if (!token || keyword.trim().length < 2) return
      run.mutate(
        { keyword: keyword.trim(), category, target_market: market, turnstile_token: token },
        { onSuccess: onDone, onSettled: () => turnstile.current?.reset() }, // tokens are single-use
      )
    }

    if (run.isPending) {
      return (
        <div className="space-y-4 py-8" role="status" aria-live="polite">
          <p className="display text-xl font-semibold">{keyword}</p>
          <div className="scanline" aria-hidden="true" />
          <p className="text-sm text-[var(--on-night-dim)]">{f.runningHint}</p>
        </div>
      )
    }

    return (
      <form onSubmit={submit} className="space-y-4">
        <label htmlFor="ft-keyword" className="sr-only">{f.keyword}</label>
        <div className="cmd">
          <ChevronRightIcon className="size-5 shrink-0 text-[var(--signal)]" aria-hidden="true" />
          <input ref={input} id="ft-keyword" className="display text-lg sm:text-xl" value={keyword} maxLength={80}
            placeholder={f.keywordPlaceholder} autoComplete="off" onChange={(e) => setKeyword(e.target.value)} />
        </div>
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <div>
            <label htmlFor="ft-category" className="text-xs text-[var(--on-night-dim)]">{f.category}</label>
            <select id="ft-category" className="night-select mt-1" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ft-market" className="text-xs text-[var(--on-night-dim)]">{f.market}</label>
            <select id="ft-market" className="night-select mt-1" value={market} onChange={(e) => setMarket(e.target.value)}>
              {MARKETS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <Turnstile ref={turnstile} onToken={setToken} />
        {run.error && (
          <p role="alert" className="text-sm font-medium text-amber-300">
            {run.error instanceof FreeToolError ? run.error.message : f.genericError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn-cobalt" disabled={!token || keyword.trim().length < 2}>{f.run}</button>
          {!token && <span className="text-sm text-[var(--on-night-dim)]">{f.verifying}</span>}
        </div>
      </form>
    )
  },
)

function Readout({ result, onReset }: { result: FreeToolResponse; onReset: () => void }) {
  const p = result.preview
  const gate = useEmailGate()
  const [email, setEmail] = useState('')
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    gate.mutate({ email: email.trim(), claimToken: result.claim_token })
  }

  return (
    <div ref={top} className="space-y-6">
      <div className="flex items-center gap-5">
        <ScoreGauge score={p.score} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{f.scoreLabel}</p>
          <p className="display mt-0.5 truncate text-lg font-semibold">{p.keyword}</p>
          <p className="text-xs text-[var(--on-night-dim)]">{f.saturation(p.saturation)}</p>
          <p className="mt-2 text-xs text-[var(--on-night-dim)]">{f.scoreNote}</p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">{f.criteriaTitle}</p>
        <CriteriaBars criteria={p.criteria} noDataLabel={f.noData} />
      </div>

      <p className="text-sm leading-relaxed text-[var(--on-night-dim)]">{p.summary}</p>

      {(p.warnings.length > 0 || p.risks.length > 0) && (
        <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm">
          <p className="font-medium text-amber-200">{f.risksTitle}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-amber-100/90">
            {p.warnings.map((w) => <li key={w}>{w}</li>)}
            {p.risks.map((r) => <li key={r.note}>{r.note}</li>)}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium">{f.ideasTitle}</h3>
        {p.ideas.map((i) => (
          <div key={i.title} className="mt-2 rounded-lg border border-[var(--line)] bg-[var(--night)] p-4">
            <p className="display font-semibold">{i.title}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-[var(--on-night-dim)]"><span>{i.format}</span><span>{f.difficulty[i.difficulty] ?? i.difficulty}</span></p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--on-night-dim)]">{i.description}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--cobalt)]/50 bg-[var(--cobalt)]/10 p-5">
        {gate.isSuccess ? (
          <div role="status">
            <p className="display text-lg font-semibold">{f.sentTitle}</p>
            <p className="mt-1 text-sm text-[var(--on-night-dim)]">{f.sentBody(gate.data)}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <p className="display text-lg font-semibold">{f.gateTitle}</p>
              <p className="mt-1 text-sm text-[var(--on-night-dim)]">{f.gateLead(p.locked_titles.length)}</p>
            </div>
            {p.locked_titles.length > 0 && (
              <ul className="space-y-2" aria-label={f.lockedLabel}>
                {p.locked_titles.map((title) => (
                  <li key={title} className="flex items-start gap-2 rounded-lg bg-[var(--night)] px-3 py-2 text-sm font-medium">
                    <LockIcon className="mt-0.5 size-4 shrink-0 text-[var(--signal)]" aria-hidden="true" />
                    <span>{title}</span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="space-y-1 text-sm text-[var(--on-night-dim)]">
              {f.gateExtras(p.hidden).map((x) => <li key={x}>+ {x}</li>)}
            </ul>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="ft-email" className="sr-only">{f.email}</label>
              <input id="ft-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--night)] px-4 py-2.5 text-[var(--on-night)] placeholder:text-[#6f7fa6] focus-visible:border-[var(--cobalt)] focus-visible:outline-none" />
              <button type="submit" disabled={gate.isPending} className="btn-cobalt">
                {gate.isPending ? f.gateSending : f.gateCta}
              </button>
            </div>
            <p className="text-xs text-[var(--on-night-dim)]">
              {f.gateBody} {f.gateAgree}{' '}
              <Link to="/terms" className="underline underline-offset-2">{t.legal.terms}</Link> {t.legal.and}{' '}
              <Link to="/privacy" className="underline underline-offset-2">{t.legal.privacy}</Link>.
            </p>
            {gate.error && <p role="alert" className="text-sm text-amber-300">{gate.error.message}</p>}
          </form>
        )}
      </div>

      <button type="button" onClick={onReset} className="text-sm text-[var(--on-night-dim)] underline underline-offset-4 hover:text-[var(--on-night)]">{f.again}</button>
    </div>
  )
}
