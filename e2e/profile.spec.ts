import { expect, test } from '@playwright/test'
import { devices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { fakeWeights } from './fakeWeights.ts'
import { logIn } from './logIn.ts'

// The backend is a fake inside the browser: these checks never change real data (profileWrites.spec.ts does).
for (const [device, options] of Object.entries(devices)) {
  for (const theme of ['dark', 'light']) {
    test.describe(`on a ${device}, ${theme}`, () => {
      test.use(options)

      test.beforeEach(async ({ page }) => {
        await page.addInitScript((saved) => localStorage.setItem('myhealth.theme', saved), theme)
      })

      test('the first profile, after leaving it for later', async ({ page }) => {
        const backend = await fakeProfile(page, null)
        await fakeWeights(page, [])
        await page.goto('/')
        await logIn(page)
        await expect(page.getByRole('heading', { level: 1, name: 'Create your profile' })).toBeVisible()
        await expectToFit(page, device)

        await page.getByRole('link', { name: 'More' }).click()
        await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()
        await page.getByRole('link', { name: 'Today' }).click()

        await page.getByLabel('Height (cm)').fill('170,5')
        await page.getByLabel('Birth date').fill('1990-01-15')
        await page.getByLabel('Female').check()
        await page.getByLabel('Light movement').check()
        await page.getByRole('button', { name: 'Save' }).click()

        await expect(page.getByRole('heading', { level: 1, name: 'Weight' })).toBeVisible()
        await expect(page.getByText(/^Your profile was created\./)).toBeFocused()
        expect(backend.profile).toEqual({ ...invented, machines: [], tapeMeasures: false })
      })

      test('an edit: an error of the API, a conflict, and saved', async ({ page }) => {
        const backend = await fakeProfile(page, invented)
        await page.goto('/more')
        await logIn(page)
        await page.getByRole('link', { name: 'Open the profile' }).click()
        const height = page.getByLabel('Height (cm)')
        const save = page.getByRole('button', { name: 'Save' })
        await expect(height).toHaveValue('170.5')
        await expect(save).toBeDisabled()

        await height.fill('300')
        await save.click()
        await expect(page.getByText('Must be 250 or less.')).toBeVisible()
        await expect(height).toBeFocused()
        await expectToFit(page, device)

        // Another device changes the activity level meanwhile.
        backend.profile = { ...invented, activityLevel: 'ON_YOUR_FEET', version: 1 }
        await height.fill('171')
        await save.click()
        await expect(page.getByRole('alert')).toContainText('What you typed is still here')
        await expect(height).toHaveValue('171')
        await expect(page.getByLabel('On your feet')).toBeChecked()

        await save.click()
        await expect(page.getByText('Your profile was saved.')).toBeFocused()
        await expect(save).toBeDisabled()
        expect(backend.profile).toEqual({
          ...invented,
          heightCm: 171,
          activityLevel: 'ON_YOUR_FEET',
          version: 2,
        })
      })

      test('leaving with unsaved changes asks first', async ({ page }) => {
        const backend = await fakeProfile(page, invented)
        await page.goto('/more')
        await logIn(page)
        await page.getByRole('link', { name: 'Open the profile' }).click()
        const height = page.getByLabel('Height (cm)')
        await height.fill('171')

        // The skip link changes the address, but doesn't leave the page.
        await page.getByRole('link', { name: 'Skip to content' }).press('Enter')
        await expect(page).toHaveURL('/more/profile#main')
        await expect(height).toHaveValue('171')

        const dialog = page.getByRole('dialog', { name: 'Leave without saving?' })
        await page.getByRole('link', { name: 'Today' }).click()
        await expect(dialog).toBeVisible()
        await expect(page.getByRole('button', { name: 'Keep editing' })).toBeFocused()
        await expectToFit(page, device)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(height).toHaveValue('171')

        // Reloading: the browser asks with its own dialog.
        const asked = page.waitForEvent('dialog')
        // Never awaited: a reload that the user cancels doesn't end.
        void page.reload().catch(() => {})
        const browserDialog = await asked
        expect(browserDialog.type()).toBe('beforeunload')
        await browserDialog.dismiss()
        await expect(height).toHaveValue('171')

        await page.getByRole('link', { name: 'Today' }).click()
        await page.getByRole('button', { name: 'Leave without saving' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
        expect(backend.saves).toBe(0)
      })
    })
  }
}
