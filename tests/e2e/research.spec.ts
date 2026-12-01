import { expect, test } from '@playwright/test'
import { createUser, signIn, uniqueEmail } from './support'

test('signed-in user runs a Lite report, reads the tabs and saves an idea', async ({ page }) => {
  const email = uniqueEmail('research')
  await createUser(email)
  await signIn(page, email)

  await page.goto('/apps/research')
  await page.getByLabel('Keyword or niche').fill('wedding seating chart')
  await page.getByRole('button', { name: /Generate report/ }).click()

  // Job status via Realtime (fake AI completes almost instantly) → "Open report".
  await page.getByTestId('job-status').getByRole('button', { name: 'Open report' }).click({ timeout: 30_000 })
  await expect(page).toHaveURL(/\/apps\/research\/reports\//)
  await expect(page.getByRole('heading', { name: 'wedding seating chart' })).toBeVisible()
  for (const tab of ['Overview', 'Keywords', 'Competition', 'Validation']) {
    await page.getByRole('tab', { name: tab }).click()
    await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true')
  }

  await page.getByRole('tab', { name: /Ideas/ }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Saved', exact: true }).first()).toHaveAttribute('aria-pressed', 'true')

  // 3 free credits − 1 for the Lite report.
  await expect(page.getByTestId('nav-credit-balance')).toHaveText('2')
})
