import { expect, test } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { fakeSkinfolds, inventSkinfolds } from './fakeSkinfolds.ts'
import { daysAgo, fakeWeights } from './fakeWeights.ts'
import { logIn } from './logIn.ts'

// The backend is a fake inside the browser: these checks never change real data (profileWrites.spec.ts does).
for (const [device, options] of Object.entries(allDevices)) {
  for (const theme of ['dark', 'light']) {
    test.describe(`on a ${device}, ${theme}`, () => {
      test.use(options)
      const size = device === 'computer' ? device : 'phone'

      test.beforeEach(async ({ page }) => {
        await page.addInitScript((saved) => localStorage.setItem('myhealth.theme', saved), theme)
      })

      test('chooses the methods, and adds the first skinfolds', async ({ page }) => {
        const backend = await fakeProfile(page, invented)
        await fakeWeights(page, [])
        const skinfolds = await fakeSkinfolds(page, [])
        await page.goto('/more/profile')
        await logIn(page)
        await page.getByLabel('Jackson-Pollock, 7 folds').check()
        await page.getByLabel('Jackson-Pollock, 3 folds').check()
        await expect(page.getByText('Triceps, Suprailiac, Thigh', { exact: true })).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('Your profile was saved.')).toBeFocused()
        expect(backend.profile?.skinfoldMethods).toEqual(['JACKSON_POLLOCK_3', 'JACKSON_POLLOCK_7'])

        await page.getByRole('link', { name: 'Body' }).click()
        await page.getByRole('link', { name: 'Skinfolds' }).click()
        await expect(page.getByRole('heading', { name: 'Add your first skinfolds' })).toBeVisible()
        await expect(page.getByLabel(/\(mm\)$/)).toHaveCount(7)
        await expectToFit(page, size)

        await page.getByLabel('Triceps (mm)').fill('18,5')
        await page.getByLabel('Suprailiac (mm)').fill('20')
        await page.getByRole('button', { name: 'Save' }).click()
        // The browser asks for the one that both methods need.
        await expect(page.getByLabel('Thigh (mm)')).toBeFocused()
        await page.getByLabel('Thigh (mm)').fill('25')
        await page.getByRole('button', { name: 'Save' }).click()

        await expect(page.getByText('The skinfolds were saved.')).toBeFocused()
        const three = page.getByRole('table', { name: 'Jackson-Pollock, 3 folds' })
        await expect(three).toContainText(/Fat\d+\.\d\skg\d+\.\d/)
        await expect(page.getByText(/some folds of this method are missing/)).toBeVisible()
        await expectToFit(page, size)
        expect(skinfolds.sessions).toHaveLength(1)
      })

      test('a year of skinfolds: the cards, a history, a taken day and a deletion', async ({ page }) => {
        await fakeProfile(page, { ...invented, skinfoldMethods: ['JACKSON_POLLOCK_3', 'JACKSON_POLLOCK_7'] })
        const backend = await fakeSkinfolds(page, inventSkinfolds(26))
        await page.goto('/body/skinfolds')
        await logIn(page)
        const three = page.getByRole('link', { name: /^Jackson-Pollock, 3 folds, \d+\.\d\s%, / })
        const seven = page.getByRole('link', { name: /^Jackson-Pollock, 7 folds, / })
        await expect(three).toBeVisible()
        // Two in a row, also on the narrowest phone.
        expect((await seven.boundingBox())?.y).toBe((await three.boundingBox())?.y)
        await expectToFit(page, size)

        await page.getByRole('link', { name: 'kg', exact: true }).click()
        await expect(
          page.getByRole('link', { name: /^Jackson-Pollock, 3 folds, \d+\.\d\skg, / }),
        ).toBeVisible()
        await seven.click()
        await expect(
          page.getByRole('heading', { level: 1, name: 'Jackson-Pollock, 7 folds' }),
        ).toBeInViewport()
        // 26 sessions, 9 of them without the chest.
        await expect(page.locator('figcaption')).toContainText(/^17 values, from \d+\.?\d*\skg on/)
        await expect(page.getByRole('row').nth(2)).toContainText('–')
        await expectToFit(page, size)

        await page.getByRole('row').nth(1).getByRole('link').click()
        await expect(page.getByRole('table', { name: 'The folds' })).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Delete the skinfolds' }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.getByRole('button', { name: 'Keep them' })).toBeFocused()
        await dialog.getByRole('button', { name: 'Delete the skinfolds' }).click()
        await expect(page.getByText('The skinfolds were deleted.')).toBeFocused()
        await expect(page).toHaveURL('/body/skinfolds/history/JACKSON_POLLOCK_7?unit=amount&done=deleted')
        expect(backend.sessions).toHaveLength(25)

        await page.getByRole('link', { name: 'Back to the skinfolds' }).click()
        await page.getByRole('link', { name: 'New skinfolds' }).click()
        await page.getByLabel('Date').fill(daysAgo(14))
        for (const fold of ['Triceps', 'Suprailiac', 'Thigh']) {
          await page.getByLabel(`${fold} (mm)`).fill('21')
        }
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByLabel('Date')).toBeFocused()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Open that day with what you typed' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Edit the skinfolds' })).toBeVisible()
        await expect(page.getByLabel('Thigh (mm)')).toHaveValue('21')
        await expect(page.getByLabel('Midaxillary (mm)')).not.toHaveValue('')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('The skinfolds were saved.')).toBeFocused()
        expect(backend.sessions.find(({ date }) => date === daysAgo(14))?.folds).toMatchObject({
          thighMm: 21,
        })
        expect(backend.sessions).toHaveLength(25)
      })
    })
  }
}
