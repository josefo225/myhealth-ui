import { expect, test } from '@playwright/test'
import { logIn } from './logIn.ts'

// Against the real backend. It never changes data: what the page must say depends on the account.
const backend = 'http://localhost:8083'
const ready = 'Your profile is ready'
const missing = 'You don’t have a profile yet'

test('the home page says whether the user has a profile, as the backend answers', async ({ page }) => {
  const answer = page.waitForResponse(
    (response) => response.url() === `${backend}/api/v1/profile` && response.request().method() === 'GET',
  )
  await page.goto('/')
  await logIn(page)

  const status = (await answer).status()
  expect([200, 404]).toContain(status)
  await expect(page.getByText(status === 200 ? ready : missing)).toBeVisible()
})

test('the home page says that the backend cannot be reached, and can try again', async ({ page }) => {
  // Blocked in the browser: the real backend keeps running.
  await page.route(`${backend}/**`, (route) => route.abort())
  await page.goto('/')
  await logIn(page)
  await expect(page.getByRole('alert')).toContainText('The server could not be reached')
  await expect(page.getByRole('alert')).toContainText('Error id: ')

  await page.unroute(`${backend}/**`)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText(ready).or(page.getByText(missing))).toBeVisible()
})
