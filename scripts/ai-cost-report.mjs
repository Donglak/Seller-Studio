#!/usr/bin/env node
// AI cost report from ai_usage_logs (D-13 monitoring). Read-only.
//   node scripts/ai-cost-report.mjs [days=30]
// Local stack by default; for production set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in the environment
// (never commit them). Fake-provider rows are excluded.
import { execSync } from 'node:child_process'

const days = Number(process.argv[2] ?? 30)
let url = process.env.SUPABASE_URL
let key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  const st = Object.fromEntries(execSync('supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]))
  url = st.API_URL
  key = st.SERVICE_ROLE_KEY
}
const since = new Date(Date.now() - days * 86_400_000).toISOString()
const headers = { apikey: key, Authorization: `Bearer ${key}` }

async function all(path) {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, { headers: { ...headers, Range: `${from}-${from + 999}` } })
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
    const page = await res.json()
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}

const logs = await all(`ai_usage_logs?select=model,cost_usd,latency_ms,input_tokens,output_tokens,created_at,anonymous_report_id,ai_jobs(job_type)&provider=neq.fake&created_at=gte.${since}`)
const task = (r) => (r.anonymous_report_id ? 'free_tool' : r.ai_jobs?.job_type ?? 'unknown')

const groups = new Map()
for (const r of logs) {
  const k = task(r)
  const g = groups.get(k) ?? { runs: 0, cost: 0, lat: [], tin: 0, tout: 0 }
  g.runs++; g.cost += Number(r.cost_usd); g.tin += r.input_tokens; g.tout += r.output_tokens
  if (r.latency_ms) g.lat.push(r.latency_ms)
  groups.set(k, g)
}
const p95 = (xs) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * 0.95))] : 0)
const fmt = (n, d = 4) => `$${n.toFixed(d)}`

console.log(`AI usage, last ${days} days (${logs.length} calls, fake provider excluded)\n`)
console.table([...groups].map(([k, g]) => ({
  task: k, runs: g.runs, total: fmt(g.cost, 2), avg: fmt(g.cost / g.runs), 'avg tokens in/out': `${Math.round(g.tin / g.runs)}/${Math.round(g.tout / g.runs)}`,
  'p95 latency s': (p95(g.lat) / 1000).toFixed(1),
})))

// Worst case per plan: every credit spent on the most expensive report type per credit.
const avg = (k, fallback) => (groups.get(k) ? groups.get(k).cost / groups.get(k).runs : fallback)
const lite = avg('research.lite', 0.0023)
const deep = avg('research.deep', 0.062)
const perCredit = Math.max(lite / 1, deep / 3)
const paddleNet = (price) => price * 0.95 - 0.5 // Paddle fee ≈ 5% + $0.50 per transaction
console.log(`\nWorst-case AI cost / net revenue (Lite ${fmt(lite)}, Deep ${fmt(deep)}, ${fmt(perCredit)} per credit; target < 15%)`)
console.table([
  { plan: 'Research monthly', credits: 60, price: 9.99 },
  { plan: 'Research yearly (per month)', credits: 60, price: 79 / 12, yearly: true },
  { plan: 'Founding monthly', credits: 150, price: 29 },
].map((p) => {
  const net = p.yearly ? paddleNet(79) / 12 : paddleNet(p.price)
  const cost = p.credits * perCredit
  return { plan: p.plan, 'AI cost': fmt(cost, 2), 'net revenue': fmt(net, 2), share: `${((cost / net) * 100).toFixed(1)}%` }
}))
