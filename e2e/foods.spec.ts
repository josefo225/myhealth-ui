import { expect, test } from '@playwright/test'
import { allDevices } from './devices.ts'
import { expectToFit } from './expectToFit.ts'
import { fakeFoods, inventFood } from './fakeFoods.ts'
import { fakeProfile, invented } from './fakeProfile.ts'
import { logIn } from './logIn.ts'

const LONG = 'Whole wheat bread with sunflower, pumpkin and sesame seeds, without added sugar, Good Oven'

const many = () => [
  ...Array.from({ length: 24 }, (_, index) => inventFood(index + 1)),
  inventFood(30, { name: LONG, portions: [{ name: '1 slice', amount: 30 }] }),
  inventFood(31, { name: 'Milk', unit: 'ML', amount: 100 }),
  inventFood(32, { name: 'Old cake', active: false }),
]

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

      test('the first food, as its label is printed, with its portions', async ({ page }) => {
        const backend = await fakeFoods(page, [])
        await page.goto('/')
        await logIn(page)
        await page.getByRole('link', { name: 'Foods' }).click()
        await expect(page.getByRole('heading', { name: 'Your list is empty' })).toBeVisible()
        await expectToFit(page, size)

        await page.getByRole('link', { name: 'New food' }).click()
        await page.getByLabel('Name', { exact: true }).fill(LONG)
        await page.getByLabel('Grams (g)').check()
        await page.getByLabel('Amount of the label (g)').fill('30')
        for (const name of ['Calories (kcal)', 'Protein (g)', 'Carbohydrates (g)', 'Fat (g)']) {
          await page.getByLabel(name).fill('2,5')
        }
        const portion = (number: number) => page.getByRole('group', { name: `Portion ${number}` })
        await expect(portion(1).getByLabel('Portion name')).toHaveValue('1 serving')
        await page.getByRole('button', { name: 'Add a portion' }).click()
        await expect(portion(2).getByLabel('Portion name')).toBeFocused()
        await page.keyboard.type('1 slice')
        await portion(2).getByLabel('Amount (g)').fill('25')
        await expectToFit(page, size)
        // With the keyboard: the button keeps the focus while the portion moves, or the other one takes it.
        await page.getByRole('button', { name: 'Up' }).nth(1).focus()
        await page.keyboard.press('Enter')
        await expect(page.getByRole('button', { name: 'Down' }).first()).toBeFocused()
        await expect(portion(1).getByLabel('Portion name')).toHaveValue('1 slice')

        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('The food was saved.')).toBeFocused()
        await expect(page.getByRole('heading', { level: 1, name: LONG })).toBeVisible()
        await expect(page.getByRole('table').first()).toContainText('Per 100\u00a0g')
        await expectToFit(page, size)
        expect(backend.foods[0].portions).toEqual([
          { name: '1 slice', amount: 25 },
          { name: '1 serving', amount: 30 },
        ])
      })

      test('many foods: pages, a search, the hidden ones, a taken name and hiding one', async ({ page }) => {
        const backend = await fakeFoods(page, many())
        await page.goto('/foods')
        await logIn(page)
        await expect(page.getByText('Page 1 of 2')).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Next' }).click()
        await expect(page.getByRole('link', { name: LONG })).toBeVisible()
        await expectToFit(page, size)

        await page.getByRole('searchbox').fill('MÍLK')
        await page.keyboard.press('Enter')
        await expect(page).toHaveURL(/\/foods\?name=M%C3%8DLK$/)
        await expect(page.getByText('Foods with “MÍLK” in their name: 1.')).toBeVisible()
        await page.getByLabel('Only the hidden foods').check()
        await expect(page.getByText(/^None of your hidden foods has/)).toBeVisible()
        await expectToFit(page, size)
        await page.goBack()
        await expect(page.getByLabel('Only the hidden foods')).not.toBeChecked()

        await page.getByRole('link', { name: /^Milk/ }).click()
        await page.getByRole('link', { name: 'Edit the food' }).click()
        await page.getByLabel('Name', { exact: true }).fill('old CAKE')
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Open the hidden food, to show it again' }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Leave without saving' }).click()
        await page.getByRole('button', { name: 'Show the food again' }).click()
        await expect(page.getByText('The food is in your list again.')).toBeFocused()
        await expect(page.getByRole('heading', { level: 1, name: 'Old cake', exact: true })).toBeVisible()
        await page.getByRole('button', { name: 'Hide the food' }).click()
        await expect(page.getByText('The food is hidden now.')).toBeFocused()
        await expectToFit(page, size)
        expect(backend.foods.find(({ id }) => id === 32)).toMatchObject({ active: false, version: 2 })
      })

      test('a food in use keeps its unit, and one of the USDA its numbers', async ({ page }) => {
        const usda = { fdcId: 2709224, name: 'Banana, raw' }
        await fakeFoods(page, [inventFood(1), inventFood(2, { usda, amount: 100 })], [1])
        await page.goto('/foods/1/edit')
        await logIn(page)
        await page.getByLabel('Milliliters (ml)').check()
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText(/so its unit cannot change/)).toBeVisible()
        await expect(page.getByLabel('Milliliters (ml)')).toBeFocused()
        await expectToFit(page, size)
        await page.getByLabel('Grams (g)').check()

        await page.getByRole('link', { name: 'Back to the foods' }).click()
        await page.getByRole('link', { name: 'Food 2' }).click()
        await expect(page.getByRole('link', { name: /FoodData Central$/ })).toBeVisible()
        await expectToFit(page, size)
        await page.getByRole('link', { name: 'Edit the food' }).click()
        await expect(page.getByText(/so its numbers cannot change/)).toBeVisible()
        await expect(page.getByRole('textbox')).toHaveCount(1)
        await expectToFit(page, size)
      })
    })
  }
}

for (const language of ['en', 'es']) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use(allDevices['small phone'])

    test('five sections fit in the bar, with Plan, which comes later', async ({ page }) => {
      await page.addInitScript((saved) => localStorage.setItem('myhealth.language', saved), language)
      await fakeProfile(page, invented)
      await fakeFoods(page, [])
      await page.goto('/foods')
      await logIn(page)
      const sections = page.getByRole('banner').getByRole('navigation').getByRole('link')
      await expect(sections).toHaveCount(4)
      // The current one is bold, which is wider, and "Plan" is the same in both languages.
      await sections.first().evaluate((today) => {
        const plan = today.cloneNode(true)
        plan.lastChild?.replaceWith('Plan')
        today.after(plan)
      })
      await expect(sections).toHaveCount(5)
      for (const section of await sections.all()) {
        const { text, box } = await section.evaluate((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          return { text: range.getBoundingClientRect().width, box: element.getBoundingClientRect().width }
        })
        expect(text).toBeLessThan(box)
      }
      await expectToFit(page, 'phone')
    })
  })
}
