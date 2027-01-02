import { expect, test } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { inventResult } from './fakeMachines.ts'
import { fakeWeights, inventWeights } from './fakeWeights.ts'
import { logIn } from './logIn.ts'

// The backend is a fake inside the browser: these checks never change real data (profileWrites.spec.ts does).
for (const [device, options] of Object.entries(allDevices)) {
  for (const theme of ['dark', 'light']) {
    test.describe(`on a ${device}, ${theme}`, () => {
      test.use(options)
      const size = device === 'computer' ? device : 'phone'

      test.beforeEach(async ({ page }) => {
        await page.addInitScript((saved) => localStorage.setItem('myhealth.theme', saved), theme)
        await fakeProfile(page, invented)
      })

      test('a year of weights: the chart, the pages and the way back', async ({ page }) => {
        await fakeWeights(page, inventWeights(400, 1))
        await page.goto('/')
        await logIn(page)
        await page.getByRole('link', { name: 'Body' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Weight' })).toBeVisible()
        await expect(page.locator('figcaption')).toContainText('values, from')
        await expectToFit(page, size)

        await page.getByRole('link', { name: '1 year' }).click()
        await expect(page).toHaveURL('/body?range=year')
        await expect(page.locator('figcaption')).toContainText(/^36\d values, from/)
        await expectToFit(page, size)

        await page.getByRole('link', { name: 'Next' }).click()
        await expect(page.getByText('Page 2 of 20')).toBeVisible()
        await expect(page.getByRole('heading', { name: 'All the weights' })).toBeInViewport()

        await page.getByRole('row').last().getByRole('link').click()
        const title = page.getByRole('heading', { level: 1, name: 'Edit the weight' })
        await expect(title).toBeInViewport()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Back to the weights' }).click()
        await expect(page).toHaveURL('/body?range=year&page=1')
      })

      test('adds, corrects and deletes a weight', async ({ page }) => {
        const backend = await fakeWeights(page, [
          { ...inventWeights(1, 1)[0], composition: inventResult(72, 0) },
        ])
        await page.goto('/body')
        await logIn(page)
        await expect(page.locator('figcaption')).toContainText('One value: ')

        await page.getByRole('link', { name: 'New weight' }).click()
        await page.getByLabel('Weight (kg)').fill('71,5')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByLabel('Date')).toBeFocused()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Open that day with what you typed' }).click()

        await expect(page.getByRole('heading', { level: 1, name: 'Edit the weight' })).toBeVisible()
        await expect(page.getByText(/What you typed is in the form/)).toBeVisible()
        await expect(page.getByLabel('Weight (kg)')).toHaveValue('71,5')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('The weight was saved.')).toBeFocused()
        expect(backend.weights).toMatchObject([
          { kilos: 71.5, composition: { fatKilos: inventResult(72, 0).fatKilos }, version: 1 },
        ])

        await page.getByRole('row').nth(1).getByRole('link').click()
        await page.getByRole('button', { name: 'Delete the weight' }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog).toContainText('The values from the machine are deleted too.')
        await expect(dialog.getByRole('button', { name: 'Keep it' })).toBeFocused()
        await expectToFit(page, size)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(page.getByRole('button', { name: 'Delete the weight' })).toBeFocused()
        // At once: the question opens again, although the browser has not said yet that it closed.
        await page.keyboard.press('Enter')
        await dialog.getByRole('button', { name: 'Delete the weight' }).click()
        await expect(page.getByText('The weight was deleted.')).toBeFocused()
        await expect(page.getByText('You don’t have any weights yet.')).toBeVisible()
      })
    })
  }
}

test('asks about unsaved changes every time, however fast the user tries to leave again', async ({
  page,
}) => {
  await fakeProfile(page, invented)
  await fakeWeights(page, [])
  await page.goto('/body/weights/new')
  await logIn(page)
  await page.getByLabel('Weight (kg)').fill('71,5')

  const more = page.getByRole('link', { name: 'More' })
  const dialog = page.getByRole('dialog', { name: 'Leave without saving?' })
  await more.focus()
  for (let attempt = 0; attempt < 30; attempt++) {
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(more).toBeFocused()
  }
  await expect(page.getByLabel('Weight (kg)')).toHaveValue('71,5')
})
