import { expect, test } from '@playwright/test'
import { logIn } from './logIn.ts'

// Against the real backend. It never changes data: what the page must say depends on the account.
const backend = 'http://localhost:8083'
const today = { level: 1, name: 'Today' }
const createProfile = { level: 1, name: 'Create your profile' }

test('the app opens Today with a profile, and the form to create it without one', async ({ page }) => {
  const answer = page.waitForResponse(
    (response) => response.url() === `${backend}/api/v1/profile` && response.request().method() === 'GET',
  )
  await page.goto('/')
  await logIn(page)

  const status = (await answer).status()
  expect([200, 404]).toContain(status)
  await expect(page.getByRole('heading', status === 200 ? today : createProfile)).toBeVisible()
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
  await expect(page.getByRole('heading', today).or(page.getByRole('heading', createProfile))).toBeVisible()
})
