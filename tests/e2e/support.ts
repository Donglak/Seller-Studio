// Helpers for E2E specs: local Supabase keys, test users, Mailpit. Local stack only.
import { execSync } from 'node:child_process'
import { expect, type Page } from '@playwright/test'

type Status = { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string; MAILPIT_URL?: string; INBUCKET_URL?: string }
let cached: Status | null = null

export function stack(): Status {
  if (cached) return cached
  const out = execSync('supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const env = Object.fromEntries(out.split(/\r?\n/).filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]))
  if (!String(env.API_URL).startsWith('http://127.0.0.1')) throw new Error('E2E runs against the local stack only')
  cached = env as unknown as Status
  return cached
}

const mailpit = () => (stack().MAILPIT_URL || stack().INBUCKET_URL || 'http://127.0.0.1:54324').replace(/\/$/, '')

export const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.com`
export const E2E_PASSWORD = 'E2e-only-password-1'

/** Confirmed user created through the admin API (local stack only). */
export async function createUser(email: string, password = E2E_PASSWORD): Promise<void> {
  const s = stack()
  const res = await fetch(`${s.API_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: s.SERVICE_ROLE_KEY, Authorization: `Bearer ${s.SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  })
  if (!res.ok) throw new Error(`createUser ${res.status} ${await res.text()}`)
}

export async function signIn(page: Page, email: string, password = E2E_PASSWORD): Promise<void> {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email' }).fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}

interface MailSummary { ID: string; Subject: string }

/** Waits for an email to `to` whose subject matches; returns its text + HTML. */
export async function waitForEmail(to: string, subject: RegExp): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${mailpit()}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)
    const list = (await res.json()) as { messages: MailSummary[] }
    const hit = list.messages.find((m) => subject.test(m.Subject))
    if (hit) {
      const msg = (await (await fetch(`${mailpit()}/api/v1/message/${hit.ID}`)).json()) as { Text: string; HTML: string }
      return `${msg.Text}\n${msg.HTML}`
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`No email matching ${subject} for ${to}`)
}

export function authLink(body: string): string {
  const m = /http:\/\/127\.0\.0\.1:54321\/auth\/v1\/verify[^\s"<)]+/.exec(body)
  if (!m) throw new Error('No auth link in email')
  return m[0].replace(/&amp;/g, '&')
}
