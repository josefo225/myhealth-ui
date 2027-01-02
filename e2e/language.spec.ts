import { expect, test, type Page } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { gatekeeper, gatekeeperLogin, logIn } from './logIn.ts'

async function expectHeading(page: Page, language: 'en' | 'es', name: string) {
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', language)
}

test.describe('in a browser in Spanish', () => {
  test.use({ locale: 'es-MX' })

  for (const [device, options] of Object.entries(allDevices)) {
    test.describe(`on a ${device}`, () => {
      test.use(options)

      test('the app is in Spanish, until the user chooses English', async ({ page }) => {
        await fakeProfile(page, invented)
        await page.goto('/')
        await logIn(page)
        await expectHeading(page, 'es', 'Hoy')
        await expect(page).toHaveTitle('Hoy · myhealth')

        await page.getByRole('link', { name: 'Más' }).click()
        await expectHeading(page, 'es', 'Más')
        await expectToFit(page, device)
        await page.getByRole('button', { name: 'English' }).click()

        // The page is opened again, in the same place and without the password.
        await expectHeading(page, 'en', 'More')
        await expect(page).toHaveURL('/more')
        await page.reload()
        await expectHeading(page, 'en', 'More')

        await page.getByRole('button', { name: 'Log out' }).click()
        await expect(page).toHaveURL(gatekeeperLogin)
        await page.goto('/more')
        await logIn(page)
        await expectHeading(page, 'en', 'More')

        await page.getByRole('button', { name: 'Español' }).click()
        await expectHeading(page, 'es', 'Más')
      })
    })
  }

  test('a page without login is in Spanish too', async ({ page }) => {
    // Blocked in the browser: the real gatekeeper keeps running.
    await page.route(`${gatekeeper}/**`, (route) => route.abort())
    await page.goto('/')
    await expectHeading(page, 'es', 'No se pudo iniciar sesión')
  })

  test('the language is set before the app starts', async ({ page }) => {
    // The app itself never runs: only the small script of index.html.
    await page.route('**/src/main.tsx', (route) => route.abort())
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  })
})
