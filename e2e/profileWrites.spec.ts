import { expect, test } from '@playwright/test'
import { logIn } from './logIn.ts'

// The only checks that change data in the real backend. They never run by default: the backend on 8083 may be
// using the owner's database.
test.skip(
  process.env.E2E_TEMPORARY_DATABASE !== 'yes',
  'Changes data: set E2E_TEMPORARY_DATABASE=yes only when the backend uses a temporary, empty database',
)

test('creates the profile and edits it in the real backend', async ({ page }) => {
  await page.goto('/')
  await logIn(page)
  const create = page.getByRole('heading', { level: 1, name: 'Create your profile' })
  await expect(create, 'The database must be empty: this user already has a profile').toBeVisible()

  const height = page.getByLabel('Height (cm)')
  const birthDate = page.getByLabel('Birth date')
  const save = page.getByRole('button', { name: 'Save' })
  await height.fill('170,55')
  await birthDate.fill('2020-01-15')
  await page.getByLabel('Female').check()
  await page.getByLabel('Light movement').check()

  await save.click()
  await expect(page.getByText('At most 3 digits before the decimal point and 1 after it.')).toBeVisible()
  await expect(height).toBeFocused()

  await height.fill('170,5')
  await save.click()
  await expect(page.getByText('The age must be from 18 to 120 years. Check the date.')).toBeVisible()
  await expect(birthDate).toBeFocused()

  await birthDate.fill('1990-01-15')
  await save.click()
  await expect(page.getByText('Your profile was created.')).toBeVisible()

  await page.getByRole('link', { name: 'More' }).click()
  await page.getByRole('link', { name: 'Open the profile' }).click()
  await expect(height).toHaveValue('170.5')
  await expect(birthDate).toHaveValue('1990-01-15')
  await expect(page.getByLabel('Female')).toBeChecked()
  await height.fill('171')
  await save.click()
  await expect(page.getByText('Your profile was saved.')).toBeVisible()

  // Another tab saved first: the version of this one is old.
  const other = await page.context().newPage()
  await other.goto('/more/profile')
  await other.getByLabel('On your feet').check()
  await other.getByRole('button', { name: 'Save' }).click()
  await expect(other.getByText('Your profile was saved.')).toBeVisible()

  await height.fill('172')
  await save.click()
  await expect(page.getByRole('alert')).toContainText('What you typed is still here')
  await expect(height).toHaveValue('172')
  await expect(page.getByLabel('On your feet')).toBeChecked()
  await save.click()
  await expect(page.getByText('Your profile was saved.')).toBeVisible()
})
