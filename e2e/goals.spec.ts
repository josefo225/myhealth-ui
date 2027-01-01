import { expect, test } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeGoals, inventGoals } from './fakeGoals.ts'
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
        await fakeProfile(page, invented)
      })

      test('the first weight leads to the first goal', async ({ page }) => {
        await fakeWeights(page, [])
        const backend = await fakeGoals(page, [])
        await page.goto('/body/weights/new')
        await logIn(page)
        await page.getByLabel('Weight (kg)').fill('72,5')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page).toHaveURL('/more/goal?done=weight')
        await expect(page.getByText(/Now choose your goal/)).toBeFocused()
        await expectToFit(page, size)

        await page.getByLabel('Lose weight').check()
        await page.getByLabel('Speed (grams per week)').fill('900')
        await page.getByRole('button', { name: 'Suggest the calories' }).click()
        await expect(page.getByText('These are the lowest calories allowed for you.')).toBeVisible()
        await expect(page.getByText(/lose about 450\sg per week/)).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('button', { name: /^Use 1200/ }).click()

        // The calories were for the speed before: they can't be saved with the new one.
        await page.getByLabel('Speed (grams per week)').fill('300')
        await expect(page.getByLabel('Calories per day')).toHaveValue('')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByLabel('Calories per day')).toBeFocused()
        expect(backend.goals).toEqual([])

        await page.getByLabel('Calories per day').fill('1100')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText(/Type 1200\skcal or more/)).toBeVisible()
        await expectToFit(page, size)
        await page.getByLabel('Calories per day').fill('1400')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('Your goal was saved. It starts today.')).toBeFocused()
        await expect(page.getByText(/it replaces it/)).toBeVisible()
        expect(backend.goals).toMatchObject([{ type: 'LOSE', gramsPerWeek: 300, startDate: daysAgo(0) }])
      })

      test('a goal below the limit, and the past ones', async ({ page }) => {
        await fakeWeights(page, inventWeights(3, 7))
        await fakeGoals(page, inventGoals(25), true)
        await page.goto('/more')
        await logIn(page)
        await page.getByRole('link', { name: 'Open the goal' }).click()
        await expect(page.getByText(/Please choose a new goal/)).toBeVisible()
        await expectToFit(page, size)

        await page.getByRole('link', { name: 'Next' }).click()
        await expect(page.getByText('Page 2 of 2')).toBeVisible()
        await expect(page.getByRole('heading', { name: 'Past goals' })).toBeInViewport()
        await expect(page.getByRole('row')).toHaveCount(6)
      })
    })
  }
}
