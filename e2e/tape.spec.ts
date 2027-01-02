import { expect, test } from '@playwright/test'
import { allDevices, devices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { fakeTape, inventTape } from './fakeTape.ts'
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

      test('turns the tape on, and adds the first measures', async ({ page }) => {
        const backend = await fakeProfile(page, invented)
        await fakeWeights(page, [])
        const tape = await fakeTape(page, [])
        await page.goto('/more/profile')
        await logIn(page)
        await page.getByLabel('I use a tape measure').check()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('Your profile was saved.')).toBeFocused()
        expect(backend.profile?.tapeMeasures).toBe(true)

        await page.getByRole('link', { name: 'Body' }).click()
        await page.getByRole('link', { name: 'Tape', exact: true }).click()
        await expect(page.getByRole('heading', { name: 'Add your first tape measures' })).toBeVisible()
        await expect(page.getByLabel(/\(cm\)$/)).toHaveCount(13)
        const arms = page.getByRole('group', { name: 'Arms', exact: true })
        const left = arms.getByLabel('Left (cm)')
        // The two sides are next to each other, except on the narrowest phone.
        if (device !== 'small phone') {
          const right = arms.getByLabel('Right (cm)')
          expect((await right.boundingBox())?.y).toBe((await left.boundingBox())?.y)
        }
        await expectToFit(page, size)

        await left.fill('28,5')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('The tape measures were saved.')).toBeFocused()
        await expect(page.getByRole('table', { name: 'The measures' })).toContainText('Left arm28.5')
        await expect(page.getByText(/^Waist-hip ratio/)).toBeHidden()
        await expectToFit(page, size)
        expect(tape.records).toHaveLength(1)
      })

      test('a year of measures: the cards, a history, a taken day and a deletion', async ({ page }) => {
        await fakeProfile(page, { ...invented, tapeMeasures: true })
        const backend = await fakeTape(page, inventTape(26))
        await page.goto('/body/tape-measures')
        await logIn(page)
        const waist = page.getByRole('link', { name: /^Waist, \d+\.\d\scm, / })
        const hips = page.getByRole('link', { name: /^Hips, / })
        await expect(waist).toBeVisible()
        // Two in a row, also on the narrowest phone.
        expect((await hips.boundingBox())?.y).toBe((await waist.boundingBox())?.y)
        await expectToFit(page, size)

        await page.getByRole('link', { name: '3 months' }).click()
        await expect(page).toHaveURL('/body/tape-measures?range=months')
        await page.getByRole('link', { name: /^Arms, Left: \d+\.\d\scm, Right: \d+\.\d\scm, / }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Arms' })).toBeInViewport()
        await expect(page.getByRole('row').nth(2)).toContainText('–')
        await expectToFit(page, size)

        await page.getByRole('row').nth(1).getByRole('link').click()
        await expect(page.getByText(/^Waist-hip ratio: 0\.\d+$/)).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('button', { name: 'Delete the tape measures' }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.getByRole('button', { name: 'Keep them' })).toBeFocused()
        await dialog.getByRole('button', { name: 'Delete the tape measures' }).click()
        await expect(page.getByText('The tape measures were deleted.')).toBeFocused()
        await expect(page).toHaveURL('/body/tape-measures/history/arms?range=months&done=deleted')
        expect(backend.records).toHaveLength(25)

        await page.getByRole('link', { name: 'Back to the tape measures' }).click()
        await page.getByRole('link', { name: 'New tape measures' }).click()
        await page.getByLabel('Date').fill(daysAgo(14))
        await page.getByLabel('Waist (cm)').fill('71')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByLabel('Date')).toBeFocused()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Open that day with what you typed' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Edit the tape measures' })).toBeVisible()
        await expect(page.getByLabel('Waist (cm)')).toHaveValue('71')
        await expect(page.getByLabel('Hips (cm)')).not.toHaveValue('')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('The tape measures were saved.')).toBeFocused()
        expect(backend.records.find(({ date }) => date === daysAgo(14))?.measures).toMatchObject({
          waistCm: 71,
        })
        expect(backend.records).toHaveLength(25)
      })
    })
  }
}

// In English they need up to 5 px more than a phone of 375 px has.
for (const { language, lastTab, width } of [
  { language: 'en', lastTab: 'Tape', width: 390 },
  { language: 'es', lastTab: 'Cinta', width: 375 },
]) {
  test.describe(`on a phone of ${width} px, in ${language}`, () => {
    test.use({ ...devices.phone, viewport: { width, height: 700 } })

    test('the four tabs of Body are in one line', async ({ page }) => {
      await page.addInitScript((saved) => localStorage.setItem('myhealth.language', saved), language)
      await fakeProfile(page, {
        ...invented,
        machines: ['INBODY'],
        skinfoldMethods: ['JACKSON_POLLOCK_3'],
        tapeMeasures: true,
      })
      await fakeWeights(page, [])
      await fakeTape(page, inventTape(3))
      await page.goto('/body/tape-measures')
      await logIn(page)
      // The first navigation of the page. The time of the charts is another one.
      const tabs = page.getByRole('main').getByRole('navigation').first().getByRole('link')
      await expect(tabs).toHaveCount(4)
      await expect(tabs.last()).toHaveText(lastTab)
      // The current one is bold, which is wider.
      for (const tab of await tabs.all()) {
        await tab.click()
        await expect(tab).toHaveAttribute('aria-current', 'page')
        const tops = await tabs.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top))
        expect(new Set(tops).size).toBe(1)
      }
    })
  })
}
