import { expect, test } from '@playwright/test'
import { gatekeeper, gatekeeperLogin, logIn } from './logIn.ts'

const appHome = 'http://localhost:5175/'

test('a user logs in through gatekeeper, stays logged in after a reload and logs out', async ({ page }) => {
  // These checks are about gatekeeper: the home page's only call gets a fixed answer (home.spec.ts uses
  // the real backend).
  await page.route('http://localhost:8083/api/v1/profile', (route) =>
    route.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': 'http://localhost:5175' } }),
  )

  // Login: the app sends the browser to gatekeeper's own login page, which brings it back to the same page.
  await page.goto('/?week=2026-12-28')
  await logIn(page)

  await expect(page).toHaveURL(`${appHome}?week=2026-12-28`)
  const home = page.getByRole('heading', { name: 'Today' })
  await expect(home).toBeVisible()

  // Reload: tokens are only in memory, gatekeeper's session brings the user back without the password.
  const visited: string[] = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) visited.push(frame.url())
  })
  await page.reload()
  await expect.poll(() => visited.some((url) => url.startsWith(`${appHome}callback`))).toBe(true)
  await expect(home).toBeVisible()
  await expect(page).toHaveURL(`${appHome}?week=2026-12-28`)
  expect(visited.some((url) => url.startsWith(gatekeeperLogin))).toBe(false)

  // Logout: the refresh token is revoked first, then gatekeeper's session ends, so coming back
  // to the app asks for the login again.
  const revoke = page.waitForRequest((request) => request.url().endsWith('/oauth2/revoke'))
  await page.getByRole('link', { name: 'More' }).click()
  await page.getByRole('button', { name: 'Log out' }).click()
  await revoke
  await expect(page).toHaveURL(gatekeeperLogin)
})

test('a visitor sees "login failed" while gatekeeper cannot be reached, and can try again', async ({
  page,
}) => {
  // Blocked in the browser: the real gatekeeper keeps running.
  await page.route(`${gatekeeper}/**`, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Login failed' })).toBeVisible()

  await page.unroute(`${gatekeeper}/**`)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page).toHaveURL(gatekeeperLogin)
})

test('an error returned to /callback shows "login failed", and trying again starts a new login', async ({
  page,
}) => {
  await page.goto('/callback?error=invalid_request&state=unknown')
  await expect(page.getByRole('heading', { name: 'Login failed' })).toBeVisible()

  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page).toHaveURL(gatekeeperLogin)
})
