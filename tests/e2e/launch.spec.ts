import { expect, test } from '@playwright/test'
import { createUser, signIn, uniqueEmail } from './support'

test('legal pages are public and linked from the landing footer', async ({ page }) => {
  await page.goto('/')
  for (const [link, heading] of [['Terms', 'Terms of Service'], ['Privacy', 'Privacy Policy'], ['Refunds', 'Refund Policy']] as const) {
    await page.getByRole('navigation', { name: 'Legal' }).getByRole('link', { name: link, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page.getByText('Paddle')).not.toHaveCount(0)
    await page.goto('/')
  }
})

test('unknown routes show the 404 page', async ({ page }) => {
  await page.goto('/this-does-not-exist')
  await expect(page.getByRole('heading', { name: 'This page does not exist' })).toBeVisible()
})

test('signed-in user sends beta feedback (desktop and mobile menu)', async ({ page }) => {
  const email = uniqueEmail('feedback')
  await createUser(email)
  await signIn(page, email)

  await page.getByRole('button', { name: 'Send feedback' }).first().click()
  await page.getByLabel('Your feedback').fill('The keyword tab helped me pick a niche.')
  await page.getByRole('dialog').getByRole('button', { name: 'Send feedback' }).click()
  await expect(page.getByText('Thanks — your feedback was sent.')).toBeVisible()
  await page.keyboard.press('Escape')

  // Mobile: the feedback sheet opens from the menu and stays open while typing.
  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Send feedback' }).click()
  await page.getByLabel('Your feedback').fill('Works on my phone too.')
  await page.getByRole('button', { name: 'Send feedback' }).last().click()
  await expect(page.getByText('Thanks — your feedback was sent.')).toBeVisible()
})
