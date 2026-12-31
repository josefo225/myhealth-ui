import { expect, type Page } from '@playwright/test'

// A local account with the USER role in myhealth, from the environment only: never written in a
// file or logged.
const email = process.env.E2E_USER_EMAIL ?? ''
const password = process.env.E2E_USER_PASSWORD ?? ''

export const gatekeeper = 'http://localhost:8081'
export const gatekeeperLogin = `${gatekeeper}/login`

/** Logs in on gatekeeper's own page, where the app has just sent the browser. */
export async function logIn(page: Page) {
  expect(email && password, 'Set E2E_USER_EMAIL and E2E_USER_PASSWORD (a local myhealth user)').toBeTruthy()
  await expect(page).toHaveURL(gatekeeperLogin)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
}
