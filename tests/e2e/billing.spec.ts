import { expect, test } from '@playwright/test'
import { createUser, signIn, uniqueEmail } from './support'

test('free user buys Research with the dev provider and gets access + credits', async ({ page }) => {
  const email = uniqueEmail('billing')
  await createUser(email)
  await signIn(page, email)

  await page.goto('/pricing')
  const research = page.locator('[data-slot="card"]', { hasText: '$9.99' })
  await research.getByRole('button', { name: 'Choose plan' }).click()

  await expect(page).toHaveURL(/\/billing\?checkout=success/)
  await expect(page.getByText('Your plan is active. Thank you!')).toBeVisible()
  await expect(page.getByTestId('nav-credit-balance')).toHaveText('60')

  // Paid plan unlocks Deep reports.
  await page.goto('/apps/research')
  await expect(page.getByRole('radio', { name: /Deep/ })).toBeEnabled()

  // Buying again is blocked: the current plan is marked.
  await page.goto('/pricing')
  await expect(page.getByRole('button', { name: 'Current plan' })).toBeDisabled()
})
