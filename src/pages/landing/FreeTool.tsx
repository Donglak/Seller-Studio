import { useRef, useState, type FormEvent } from 'react'
import { LockIcon } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES, MARKETS } from '@shared/research/report'
import type { FreeToolResponse } from '@shared/funnel/freeTool'
import { t } from '@/strings/en'
import { FreeToolError, useEmailGate, useRunFreeTool } from './freeToolApi'
import { Turnstile, type TurnstileHandle } from './Turnstile'

const f = t.freeTool

/** The hero worksheet: form → pencil progress → preview + email gate → "check your inbox". */
export function FreeTool() {
  const run = useRunFreeTool()
  const [result, setResult] = useState<FreeToolResponse | null>(null)

  if (result) return <Preview result={result} onReset={() => { setResult(null); run.reset() }} />
  return <RunForm run={run} onDone={setResult} />
}

function RunForm({ run, onDone }: { run: ReturnType<typeof useRunFreeTool>; onDone: (r: FreeToolResponse) => void }) {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<string>('Other')
  const [market, setMarket] = useState<string>('US')
  const [token, setToken] = useState<string | null>(null)
  const turnstile = useRef<TurnstileHandle>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!token || keyword.trim().length < 2) return
    run.mutate(
      { keyword: keyword.trim(), category, target_market: market, turnstile_token: token },
      { onSuccess: onDone, onSettled: () => turnstile.current?.reset() },  // tokens are single-use
    )
  }

  if (run.isPending) {
    return (
      <div className="space-y-5 py-6" role="status" aria-live="polite">
        <p className="display text-2xl font-semibold">{f.running}</p>
        <div className="pencil-line" aria-hidden="true" />
        <p className="text-sm text-[var(--pencil)]">{f.runningHint}</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label htmlFor="ft-keyword" className="text-sm font-medium">{f.keyword}</label>
        <input id="ft-keyword" className="field display mt-1 text-2xl font-semibold sm:text-3xl" value={keyword} maxLength={80}
          placeholder={f.keywordPlaceholder} autoComplete="off" onChange={(e) => setKeyword(e.target.value)} />
      </div>
      <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="ft-category" className="text-sm font-medium">{f.category}</label>
          <select id="ft-category" className="field mt-1" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ft-market" className="text-sm font-medium">{f.market}</label>
          <select id="ft-market" className="field mt-1" value={market} onChange={(e) => setMarket(e.target.value)}>
            {MARKETS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <Turnstile ref={turnstile} onToken={setToken} />
      {run.error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {run.error instanceof FreeToolError ? run.error.message : f.genericError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="ink-button" disabled={!token || keyword.trim().length < 2}>{f.run}</button>
        {!token && <span className="text-sm text-[var(--pencil)]">{f.verifying}</span>}
      </div>
    </form>
  )
}

function Preview({ result, onReset }: { result: FreeToolResponse; onReset: () => void }) {
  const p = result.preview
  const gate = useEmailGate()
  const [email, setEmail] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    gate.mutate({ email: email.trim(), claimToken: result.claim_token })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium">{f.scoreLabel}</p>
          <p className="display text-7xl font-bold leading-none sm:text-8xl"><span className="marker">{Math.round(p.score)}</span></p>
        </div>
        <div className="max-w-xs text-sm text-[var(--pencil)]">
          <p className="font-medium text-[var(--ink)]">{p.keyword}</p>
          <p>{f.saturation(p.saturation)}</p>
          <p className="mt-1">{f.scoreNote}</p>
        </div>
      </div>

      <p className="leading-relaxed">{p.summary}</p>

      {(p.warnings.length > 0 || p.risks.length > 0) && (
        <div className="rounded border-l-4 border-amber-500 bg-amber-50 p-3 text-sm">
          <p className="font-medium">{f.risksTitle}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {p.warnings.map((w) => <li key={w}>{w}</li>)}
            {p.risks.map((r) => <li key={r.note}>{r.note}</li>)}
          </ul>
        </div>
      )}

      <div>
        <h3 className="display text-xl font-semibold">{f.ideasTitle}</h3>
        <ul className="mt-3 space-y-4">
          {p.ideas.map((i) => (
            <li key={i.title} className="border-b border-[var(--dot)] pb-4 last:border-0">
              <p className="font-semibold">{i.title}</p>
              <p className="flex flex-wrap gap-x-4 text-sm text-[var(--pencil)]"><span>{i.format}</span><span>{f.difficulty[i.difficulty] ?? i.difficulty}</span></p>
              <p className="mt-1 text-sm leading-relaxed">{i.description}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded bg-[var(--ink)] p-5 text-[var(--paper)]">
        {gate.isSuccess ? (
          <div role="status">
            <p className="display text-xl font-semibold">{f.sentTitle}</p>
            <p className="mt-1 text-sm opacity-90">{f.sentBody(gate.data)}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <p className="display text-xl font-semibold">{f.gateTitle}</p>
              <p className="mt-1 text-sm opacity-90">{f.gateLead(p.locked_titles.length)}</p>
            </div>
            {p.locked_titles.length > 0 && (
              <ul className="space-y-2" aria-label={f.lockedLabel}>
                {p.locked_titles.map((title) => (
                  <li key={title} className="flex items-start gap-2 rounded bg-white/10 px-3 py-2 text-sm font-medium">
                    <LockIcon className="mt-0.5 size-4 shrink-0 text-[var(--marker)]" aria-hidden="true" />
                    <span>{title}</span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="space-y-1 text-sm opacity-90">
              {f.gateExtras(p.hidden).map((x) => <li key={x}>+ {x}</li>)}
            </ul>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="ft-email" className="sr-only">{f.email}</label>
              <input id="ft-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 rounded-full border-0 bg-white px-4 py-2.5 text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marker)]" />
              <button type="submit" disabled={gate.isPending}
                className="rounded-full bg-[var(--marker)] px-5 py-2.5 font-semibold text-[var(--ink)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {gate.isPending ? f.gateSending : f.gateCta}
              </button>
            </div>
            <p className="text-xs opacity-75">
              {f.gateBody} {f.gateAgree}{' '}
              <Link to="/terms" className="underline underline-offset-2">{t.legal.terms}</Link> {t.legal.and}{' '}
              <Link to="/privacy" className="underline underline-offset-2">{t.legal.privacy}</Link>.
            </p>
            {gate.error && <p role="alert" className="text-sm text-amber-200">{gate.error.message}</p>}
          </form>
        )}
      </div>

      <button type="button" onClick={onReset} className="text-sm underline underline-offset-4">{f.again}</button>
    </div>
  )
}
