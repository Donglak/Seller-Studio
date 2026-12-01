import { expect, test } from '@playwright/test'
import { authLink, uniqueEmail, waitForEmail } from './support'

test('visitor runs the free tool, leaves an email and gets the full report in a new workspace', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.getByLabel('Niche or keyword').fill('toddler busy book')
  await page.getByLabel('Category').selectOption('Kids Education')
  const run = page.getByRole('button', { name: 'Run free report' })
  await expect(run).toBeEnabled() // Turnstile test key issued a token
  await run.click()

  // Preview: score, one full idea, locked titles behind the email gate.
  await expect(page.getByText('Opportunity score', { exact: true })).toBeVisible()
  await expect(page.getByText('Your first product idea', { exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Locked until you save the report' }).getByRole('listitem')).toHaveCount(2)

  const email = uniqueEmail('funnel')
  await page.getByRole('textbox', { name: 'Email' }).fill(email)
  await page.getByRole('button', { name: 'Send my report' }).click()
  await expect(page.getByText('Check your inbox')).toBeVisible()

  // Magic link (new user ⇒ confirm-signup email) → /claim → full report.
  await page.goto(authLink(await waitForEmail(email, /confirm|magic|sign/i)))
  await expect(page).toHaveURL(/\/apps\/research\/reports\//)
  await expect(page.getByRole('heading', { name: 'toddler busy book' })).toBeVisible()
  await expect(page.getByRole('tab', { name: /Ideas \(3\)/ })).toBeVisible()

  // Welcome email once the verified user is in the app.
  await waitForEmail(email, /Welcome to/)
})
