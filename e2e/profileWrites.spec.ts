import { expect, test } from '@playwright/test'
import { logIn } from './logIn.ts'

// The only checks that change data in the real backend. They never run by default: the backend on 8083 may be
// using the owner's database.
test.skip(
  process.env.E2E_TEMPORARY_DATABASE !== 'yes',
  'Changes data: set E2E_TEMPORARY_DATABASE=yes only when the backend uses a temporary, empty database',
)

test('creates the profile, a weight and a goal, and changes them in the real backend', async ({ page }) => {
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
  await expect(page.getByText('The age must be from 18 to 120 years. Check the birth date.')).toBeVisible()
  await expect(birthDate).toBeFocused()

  await birthDate.fill('1990-01-15')
  await save.click()
  await expect(page.getByText(/^Your profile was created\./)).toBeVisible()

  // The first weight, and what the API refuses.
  await page.getByRole('link', { name: 'New weight' }).click()
  const kilos = page.getByLabel('Weight (kg)')
  const date = page.getByLabel('Date')
  const today = await date.inputValue()
  await kilos.fill('301')
  await save.click()
  await expect(page.getByText('Must be 300 or less.')).toBeVisible()
  await expect(kilos).toBeFocused()
  await kilos.fill('80,5')
  await save.click()

  // The first weight leads to the first goal: the suggestion, a target that is too low, and today's goal replaced.
  await expect(page.getByText(/Now choose your goal/)).toBeFocused()
  const calories = page.getByLabel('Calories per day')
  await page.getByLabel('Lose weight').check()
  await page.getByRole('button', { name: 'Suggest the calories' }).click()
  await page.getByRole('button', { name: /^Use / }).click()
  await expect(calories).toHaveValue(/^\d{4}$/)
  await calories.fill('500')
  await save.click()
  await expect(page.getByText(/^The target is too low for you/)).toBeVisible()
  await expect(calories).toBeFocused()
  await calories.fill('2000')
  await save.click()
  await expect(page.getByText('Your goal was saved. It starts today.')).toBeFocused()
  await page.getByLabel('Maintain weight').check()
  await calories.fill('2100')
  await save.click()
  await expect(page.getByText(/^2100\skcal$/)).toBeVisible()
  await expect(page.getByText('Your goal was saved. It starts today.')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Past goals' })).toBeHidden()

  await page.getByRole('link', { name: 'Body' }).click()
  await expect(page.getByRole('row').nth(1)).toHaveText(/80\.5027\.7$/)

  // The day is taken: the API's error leads to the weight that has it.
  await page.getByRole('link', { name: 'New weight' }).click()
  await kilos.fill('82')
  await save.click()
  await expect(date).toBeFocused()
  await page.getByRole('link', { name: 'Edit the weight of that day' }).click()
  await page.getByRole('button', { name: 'Leave without saving' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Edit the weight' })).toBeVisible()
  await expect(kilos).toHaveValue('80.5')
  await expect(date).toHaveValue(today)
  await kilos.fill('80')
  await save.click()
  await expect(page.getByText('One weight: 80 kg on')).toBeVisible()

  await page.getByRole('row').nth(1).getByRole('link').click()
  await page.getByRole('button', { name: 'Delete the weight' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete the weight' }).click()
  await expect(page.getByText('The weight was deleted.')).toBeFocused()
  await expect(page.getByText('You don’t have any weights yet.')).toBeVisible()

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
