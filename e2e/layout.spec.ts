import { expect, test, type Page } from '@playwright/test'
import { devices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { gatekeeperLogin, logIn } from './logIn.ts'

const html = (page: Page) => page.locator('html')

/** The browser's own bar has the header's color. */
async function expectBrowserBarToMatch(page: Page) {
  const [bar, header] = await page.locator('header').evaluate((element) => {
    const probe = document.createElement('i')
    probe.style.color = document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? ''
    element.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return [color, getComputedStyle(element).backgroundColor]
  })
  expect(bar).toBe(header)
}

for (const [device, options] of Object.entries(devices)) {
  test.describe(`on a ${device}`, () => {
    // The device prefers light: the app starts dark anyway.
    test.use({ ...options, colorScheme: 'light' })

    test('the navigation, both themes, and logging out from More', async ({ page }) => {
      // About the layout, whatever the account has in the real backend.
      await fakeProfile(page, invented)
      await page.goto('/')
      await logIn(page)
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
      await expect(html(page)).toHaveAttribute('data-theme', 'dark')
      await expectBrowserBarToMatch(page)
      await expectToFit(page, device)

      const bar = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
      if (device === 'phone') {
        expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBe(options.viewport.height)
      } else {
        expect(bar?.y).toBe(0)
      }

      await page.getByRole('link', { name: 'More' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'More' })).toBeVisible()
      await expect(page).toHaveURL('/more')
      await expectToFit(page, device)

      await page.getByRole('button', { name: 'Light theme' }).click()
      await expect(html(page)).toHaveAttribute('data-theme', 'light')
      await expectBrowserBarToMatch(page)

      await page.reload()
      await expect(page.getByRole('button', { name: 'Dark theme' })).toBeVisible()
      await expect(html(page)).toHaveAttribute('data-theme', 'light')
      await expectBrowserBarToMatch(page)
      await expectToFit(page, device)

      await page.getByRole('link', { name: 'Today' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
      await expectToFit(page, device)

      await page.getByRole('link', { name: 'More' }).click()
      await page.getByRole('button', { name: 'Log out' }).click()
      await expect(page).toHaveURL(gatekeeperLogin)
    })

    for (const theme of ['dark', 'light']) {
      test(`the ${theme} error page fits, and the user can log out from it`, async ({ page }) => {
        await page.addInitScript((saved) => localStorage.setItem('myhealth.theme', saved), theme)
        // Blocked in the browser: the real backend keeps running.
        await page.route('http://localhost:8083/**', (route) => route.abort())
        await page.goto('/')
        await logIn(page)
        await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
        await expect(html(page)).toHaveAttribute('data-theme', theme)
        await expectToFit(page, device)

        await page.getByRole('button', { name: 'Log out' }).click()
        await expect(page).toHaveURL(gatekeeperLogin)
      })
    }
  })
}

test('the saved theme is set before the app starts, so the wrong one never shows', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myhealth.theme', 'light'))
  // The app itself never runs: only the small script of index.html.
  await page.route('**/src/main.tsx', (route) => route.abort())
  await page.goto('/')
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
})
