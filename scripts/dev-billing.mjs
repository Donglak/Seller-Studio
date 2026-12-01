#!/usr/bin/env node
// Local-only: send signed dev-provider events to payment-webhook to exercise the subscription lifecycle.
//   node scripts/dev-billing.mjs <renew|cancel|past_due|end|replay> <user-email>
// renew    → new period starting now, status active (credit reset)
// cancel   → cancel_at_period_end = true (access kept)
// past_due → next period, status past_due (no new credits, access kept)
// end      → status canceled (access removed)
// replay   → resend the latest dev event unchanged (must return "duplicate")
// Needs the local stack (`supabase start`) and DEV_WEBHOOK_SECRET in supabase/functions/.env.
import { execSync } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'

const [action, email] = process.argv.slice(2)
if (!['renew', 'cancel', 'past_due', 'end', 'replay'].includes(action) || !email) {
  console.error('Usage: node scripts/dev-billing.mjs <renew|cancel|past_due|end|replay> <user-email>')
  process.exit(1)
}

const fnEnv = Object.fromEntries(readFileSync(new URL('../supabase/functions/.env', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const secret = fnEnv.DEV_WEBHOOK_SECRET
if (!secret) throw new Error('DEV_WEBHOOK_SECRET missing in supabase/functions/.env')

const status = Object.fromEntries(execSync('supabase status -o env', { encoding: 'utf8' })
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]))
const api = status.API_URL
const serviceKey = status.SERVICE_ROLE_KEY
if (!api?.startsWith('http://127.0.0.1') || !serviceKey) throw new Error('Local Supabase not running (dev billing is local-only).')

async function rest(path) {
  const res = await fetch(`${api}/rest/v1/${path}`, { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
  return res.json()
}

async function send(raw) {
  const ts = Math.floor(Date.now() / 1000)
  const sig = createHmac('sha256', secret).update(`${ts}:${raw}`).digest('hex')
  const res = await fetch(`${api}/functions/v1/payment-webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Dev-Signature': `ts=${ts};h1=${sig}` },
    body: raw,
  })
  console.log(res.status, await res.text())
}

if (action === 'replay') {
  const [last] = await rest('payment_events?provider=eq.dev&select=payload&order=created_at.desc&limit=1')
  if (!last) throw new Error('No dev events yet.')
  await send(JSON.stringify(last.payload))
  process.exit(0)
}

const [profile] = await rest(`profiles?email=eq.${encodeURIComponent(email)}&select=id`)
if (!profile) throw new Error(`No user ${email}`)
const [sub] = await rest(`subscriptions?user_id=eq.${profile.id}&provider=eq.dev&select=provider_subscription_id,provider_customer_id,status,current_period_start,current_period_end,cancel_at_period_end,plans(code,interval)&order=created_at.desc&limit=1`)
if (!sub) throw new Error(`${email} has no dev subscription — buy one from /pricing first.`)

// Same clamping as addMonthsClamped() in _shared/billing/dev.ts.
const next = (iso) => {
  const d = new Date(iso)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + (sub.plans.interval === 'year' ? 12 : 1))
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()))
  return d.toISOString()
}
const data = {
  subscription_id: sub.provider_subscription_id,
  customer_id: sub.provider_customer_id,
  user_id: profile.id,
  plan_code: sub.plans.code,
  status: sub.status,
  period_start: sub.current_period_start,
  period_end: sub.current_period_end,
  cancel_at_period_end: sub.cancel_at_period_end,
}
if (action === 'renew' || action === 'past_due') {
  // Simulate the renewal happening now (the real one would start at the old period end).
  const now = new Date().toISOString()
  data.period_start = now
  data.period_end = next(now)
  data.status = action === 'renew' ? 'active' : 'past_due'
}
if (action === 'cancel') data.cancel_at_period_end = true
if (action === 'end') data.status = 'canceled'

await send(JSON.stringify({
  event_id: `dev_evt_${randomUUID()}`,
  event_type: 'subscription.updated',
  occurred_at: new Date().toISOString(),
  data,
}))
