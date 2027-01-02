import { expect, type Page } from '@playwright/test'

/** What every page must meet: nothing wider than the screen, and controls a finger can hit on a phone. */
export async function expectToFit(page: Page, device: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)
  if (device === 'phone') {
    const controls =
      'button, nav a, header a, .button, select, input:not([type=radio], [type=checkbox], [type=hidden]), label:has(input)'
    for (const control of await page.locator(controls).all()) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
  }
}
