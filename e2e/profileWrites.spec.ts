import { expect, test } from '@playwright/test'
import { logIn } from './logIn.ts'

// The only checks that change data in the real backend. They never run by default: the backend on 8083 may be
// using the owner's database.
test.skip(
  process.env.E2E_TEMPORARY_DATABASE !== 'yes',
  'Changes data: set E2E_TEMPORARY_DATABASE=yes only when the backend uses a temporary, empty database',
)

test('creates the profile, a weight, a goal and skinfolds, and changes them in the real backend', async ({
  page,
}) => {
  await page.goto('/')
  await logIn(page)
  const create = page.getByRole('heading', { level: 1, name: 'Create your profile' })
  await expect(create, 'The database must be empty: this user already has a profile').toBeVisible()

  const height = page.getByLabel('Height (cm)')
  const birthDate = page.getByLabel('Birth date')
  const save = page.getByRole('button', { name: 'Save', exact: true })
  await height.fill('170,55')
  await birthDate.fill('2020-01-15')
  await page.getByLabel('Female').check()
  await page.getByLabel('Light movement').check()

  await save.click()
  await expect(page.getByText('Maximum digits: 3 before the decimal point and 1 after it.')).toBeVisible()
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
  await page.getByRole('link', { name: 'Open that day with what you typed' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Edit the weight' })).toBeVisible()
  await expect(kilos).toHaveValue('82')
  await expect(date).toHaveValue(today)
  await kilos.fill('80')
  await save.click()
  await expect(page.getByText(/^One value: 80\skg on/)).toBeVisible()

  // A machine in the profile, and its result in the weight of today.
  await page.getByRole('link', { name: 'More' }).click()
  await page.getByRole('link', { name: 'Open the profile' }).click()
  await page.getByLabel('InBody').check()
  await save.click()
  await expect(page.getByText('Your profile was saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Body' }).click()
  await page.getByRole('row').nth(1).getByRole('link').click()
  await page.getByRole('button', { name: 'Add the machine’s result' }).click()
  const whole = page.getByRole('group', { name: 'Whole body' })
  await whole.getByLabel('Fat (kg)').fill('16,1')
  await whole.getByLabel('Water (L)').fill('90')
  await whole.getByLabel('Protein (kg)').fill('13.4')
  await whole.getByLabel('Minerals (kg)').fill('4.3')
  await whole.getByLabel('Waist-hip ratio').fill('9')
  await save.click()
  await expect(page.getByText('Must be 2 or less.')).toBeVisible()
  await expect(whole.getByLabel('Waist-hip ratio')).toBeFocused()
  await whole.getByLabel('Waist-hip ratio').fill('0.9')
  await save.click()
  await expect(page.getByText(/^More than the whole weight/)).toBeVisible()
  await expect(whole.getByLabel('Water (L)')).toBeFocused()
  await whole.getByLabel('Water (L)').fill('46.2')
  await save.click()
  await expect(page.getByText('The weight was saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Machines' }).click()
  await page.getByRole('link', { name: /^Fat, 20\.1\s%, / }).click()
  await expect(page.getByText(/^One value: 20\.1\s% on/)).toBeVisible()
  await page.getByRole('row').nth(1).getByRole('link').click()
  await expect(page.getByRole('table', { name: 'Where the weight is' })).toContainText('Water46.20')
  await page.getByRole('button', { name: 'Remove the machine’s result' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove the machine’s result' }).click()
  await expect(page.getByText(/The weight is still there/)).toBeFocused()

  // The skinfolds: a fold that is too big, the two methods, a taken day, and the deletion.
  await page.getByRole('link', { name: 'More' }).click()
  await page.getByRole('link', { name: 'Open the profile' }).click()
  await page.getByLabel('Jackson-Pollock, 3 folds').check()
  await page.getByLabel('Jackson-Pollock, 7 folds').check()
  await save.click()
  await expect(page.getByText('Your profile was saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Body' }).click()
  await page.getByRole('link', { name: 'Skinfolds' }).click()
  await page.getByLabel('Triceps (mm)').fill('101')
  await page.getByLabel('Suprailiac (mm)').fill('20')
  await page.getByLabel('Thigh (mm)').fill('25,5')
  await save.click()
  await expect(page.getByText('Must be 100 or less.')).toBeVisible()
  await expect(page.getByLabel('Triceps (mm)')).toBeFocused()
  await page.getByLabel('Triceps (mm)').fill('18')
  await save.click()
  await expect(page.getByText('The skinfolds were saved.')).toBeFocused()
  await expect(page.getByRole('table', { name: 'Jackson-Pollock, 3 folds' })).toContainText(
    /Fat\d+\.\d\skg\d/,
  )
  await expect(page.getByText(/some folds of this method are missing/)).toBeVisible()
  await expect(page.getByText(/with your weight of 80\skg on/)).toBeVisible()
  await page.getByRole('link', { name: 'Back to the skinfolds' }).click()
  await page.getByRole('link', { name: 'New skinfolds' }).click()
  for (const fold of ['Chest', 'Midaxillary', 'Triceps', 'Subscapular', 'Abdomen', 'Suprailiac', 'Thigh']) {
    await page.getByLabel(`${fold} (mm)`).fill('19')
  }
  await save.click()
  await page.getByRole('link', { name: 'Open that day with what you typed' }).click()
  await save.click()
  await expect(page.getByRole('table', { name: 'Jackson-Pollock, 7 folds' })).toContainText(
    /Fat\d+\.\d\skg\d/,
  )
  await page.getByRole('button', { name: 'Delete the skinfolds' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete the skinfolds' }).click()
  await expect(page.getByText('The skinfolds were deleted.')).toBeFocused()

  await page.getByRole('link', { name: 'Body' }).click()
  await page.getByRole('row').nth(1).getByRole('link').click()
  await expect(kilos).toHaveValue('80')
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
