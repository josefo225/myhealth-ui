import { expect, test } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { inventResult } from './fakeMachines.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { daysAgo, fakeWeights, inventWeights } from './fakeWeights.ts'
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

      test('chooses the machines, and adds a result to the weight of today', async ({ page }) => {
        const backend = await fakeProfile(page, { ...invented, machines: [] })
        const { weights } = await fakeWeights(page, inventWeights(1, 1))
        await page.goto('/body')
        await logIn(page)
        await expect(page.getByRole('heading', { level: 1, name: 'Weight' })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Machines' })).toBeHidden()

        await page.getByRole('link', { name: 'More' }).click()
        await page.getByRole('link', { name: 'Open the profile' }).click()
        await page.getByLabel('InBody').check()
        await page.getByLabel('Another machine').check()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('Your profile was saved.')).toBeFocused()
        expect(backend.profile?.machines).toEqual(['INBODY', 'OTHER'])

        await page.getByRole('link', { name: 'Body' }).click()
        await page.getByRole('link', { name: 'Machines' }).click()
        await page.getByLabel('Another machine').check()
        await page.getByLabel('Weight (kg)').fill('71,5')
        await page.getByLabel('Fat (%)').fill('27,5')
        await page.getByLabel('InBody').check()
        await expect(page.getByText(/^InBody doesn’t have these values.+Fat \(%\): 27,5\./)).toBeVisible()
        await expectToFit(page, size)

        const whole = page.getByRole('group', { name: 'Whole body' })
        await whole.getByLabel('Fat (kg)').fill('19,7')
        await whole.getByLabel('Water (L)').fill('380')
        await page.getByRole('button', { name: 'Save' }).click()
        // The day has a weight: what was typed goes with the user.
        await expect(page.getByLabel('Date')).toBeFocused()
        await page.getByRole('link', { name: 'Open that day with what you typed' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Edit the result' })).toBeVisible()
        await expect(whole.getByLabel('Fat (kg)')).toHaveValue('19,7')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(whole.getByLabel('Water (L)')).toBeFocused()
        await expect(page.getByText(/^More than the whole weight \(71\.5\skg\)/)).toBeVisible()
        await expectToFit(page, size)
        await whole.getByLabel('Water (L)').fill('38')
        await page.getByRole('button', { name: 'Save' }).click()

        await expect(page.getByText('The result was saved.')).toBeFocused()
        await expect(page.getByRole('table', { name: 'Values' })).toContainText('Water38.00')
        await expectToFit(page, size)
        expect(weights).toHaveLength(1)
      })

      test('a year of results: the cards, a history, a result and its removal', async ({ page }) => {
        await fakeProfile(page, invented)
        const history = inventWeights(26, 14).map((weight, index) => ({
          ...weight,
          composition: inventResult(weight.kilos, index, index < 8 ? 'SMARTBODY' : 'INBODY'),
        }))
        history[3].composition.muscleKilos = null
        const backend = await fakeWeights(page, history)
        await page.goto('/body/machines')
        await logIn(page)
        const fat = page.getByRole('link', { name: /^Fat, \d+\.\d\s%, / })
        await expect(fat).toBeVisible()
        await expect(page.getByRole('link', { name: 'Trunk, Lean: ' })).toBeVisible()
        await expectToFit(page, size)
        // Two in a row, also on the narrowest phone.
        const muscle = page.getByRole('link', { name: /^Muscle, / })
        expect((await muscle.boundingBox())?.y).toBe((await fat.boundingBox())?.y)

        await page.getByRole('link', { name: 'kg', exact: true }).click()
        await expect(page.getByRole('link', { name: /^Fat, \d+\.\d\d\skg, / })).toBeVisible()
        await expect(page).toHaveURL('/body/machines?unit=amount')
        await muscle.click()

        await expect(page.getByRole('heading', { level: 1, name: 'Muscle' })).toBeInViewport()
        await expect(page.locator('figcaption')).toContainText(/^25 values, from \d+\.?\d*\skg on/)
        await expect(page.locator('figcaption')).toContainText('from InBody to SmartBody')
        await expect(page.getByRole('row').nth(4)).toContainText('–')
        await expectToFit(page, size)
        await page.getByRole('link', { name: '3 months' }).click()
        await expect(page).toHaveURL('/body/machines/history/muscle?unit=amount&range=months')

        await page.getByRole('row').nth(1).getByRole('link').click()
        await expect(page.getByRole('table', { name: 'Where the weight is' })).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Remove the machine’s result' }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog).toContainText('stays.')
        await expect(dialog.getByRole('button', { name: 'Keep it' })).toBeFocused()
        await dialog.getByRole('button', { name: 'Remove the machine’s result' }).click()
        await expect(page.getByText(/The weight is still there/)).toBeFocused()
        await expect(page).toHaveURL('/body/machines/history/muscle?unit=amount&range=months&done=removed')
        await page.getByRole('link', { name: 'Back to the results' }).click()
        await expect(page).toHaveURL('/body/machines?unit=amount&range=months')

        await page.getByRole('link', { name: /^Trunk, / }).click()
        await expect(page.locator('figcaption')).toContainText('Lean mass: ')
        await expectToFit(page, size)
        expect(backend.weights.find(({ date }) => date === daysAgo(0))).toMatchObject({ composition: null })
      })
    })
  }
}
