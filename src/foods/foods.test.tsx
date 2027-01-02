import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import { problem } from '../test/records.ts'
import type { Food } from './types.ts'

const bread: Food = {
  id: 1,
  name: 'Bread',
  unit: 'G',
  amount: 30,
  nutrients: { kcal: 120, proteinGrams: 3, carbsGrams: 20.5, fatGrams: 2.5 },
  per100: { kcal: 400, proteinGrams: 10, carbsGrams: 68.3, fatGrams: 8.3 },
  portions: [
    { name: '1 slice', amount: 30 },
    { name: '1 loaf', amount: 500 },
  ],
  usda: null,
  active: true,
  version: 4,
}
const milk: Food = { ...bread, id: 2, name: 'Milk', unit: 'ML', amount: 100, portions: [], version: 0 }
const oldCake: Food = { ...bread, id: 3, name: 'Old cake', active: false }
const banana: Food = {
  ...milk,
  id: 4,
  name: 'Plátano',
  unit: 'G',
  usda: { fdcId: 2709224, name: 'Banana, raw' },
}

/** The backend. */
let stored: Food[]
let pageSize: number
let answerSave: () => Response
let asked: string[]
let saves: { method: string; path: string; body: Record<string, unknown> }[]

beforeEach(async () => {
  stored = [bread, milk, oldCake, banana]
  pageSize = 20
  asked = []
  saves = []
  answerSave = () => jsonResponse(200, stored[0])
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { pathname, search, searchParams: params } = new URL(String(input))
    const path = pathname.replace('/api/v1', '')
    if (init?.method !== 'GET') {
      saves.push({ method: String(init?.method), path, body: JSON.parse(String(init?.body)) })
      return answerSave()
    }
    asked.push(path + search)
    const id = /^\/foods\/(\d+)$/.exec(path)?.[1]
    if (id) {
      const food = stored.find((one) => String(one.id) === id)
      return food ? jsonResponse(200, food) : problem(404, 'food.notFound', { args: { id: 9 } })
    }
    const all = stored.filter(
      ({ active, name }) =>
        active === (params.get('active') !== 'false') &&
        name.toLowerCase().includes((params.get('name') ?? '').toLowerCase()),
    )
    const number = Number(params.get('page') ?? 0)
    return jsonResponse(200, {
      content: all.slice(number * pageSize, (number + 1) * pageSize),
      page: {
        size: pageSize,
        number,
        totalElements: all.length,
        totalPages: Math.ceil(all.length / pageSize),
      },
    })
  })
  await logInAs()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const { container } = render(<RouterProvider router={router} />)
  return { router, container }
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name })
const box = (name: string) => screen.getByRole('textbox', { name })
const button = (name: string) => screen.getByRole('button', { name })
const link = (name: string) => screen.getByRole('link', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const rows = () => screen.getAllByRole('row').map((row) => row.textContent)
const inPortion = (number: number) => within(screen.getByRole('group', { name: `Portion ${number}` }))
const portions = () =>
  screen.queryAllByRole('group', { name: /^Portion \d/ }).map((one) =>
    within(one)
      .getAllByRole<HTMLInputElement>('textbox')
      .map(({ value }) => value),
  )
const nameOf = (number: number) => inPortion(number).getByRole('textbox', { name: 'Portion name' })
const amountOf = (number: number) => inPortion(number).getByRole('textbox', { name: 'Amount (g)' })
/** The button of a portion, which is next to its group. */
const portionButton = (number: number, name: string) => screen.getAllByRole('button', { name })[number - 1]
const foods = async () =>
  within(await screen.findByRole('list', { name: /foods$/i }))
    .getAllByRole('link')
    .map((one) => one.textContent)

function fillLabel(values: Partial<Record<string, string>> = {}) {
  const all = {
    Name: 'Rice',
    'Calories (kcal)': '120',
    'Protein (g)': '3',
    'Carbohydrates (g)': '20,5',
    'Fat (g)': '0',
    ...values,
  }
  for (const [name, value] of Object.entries(all)) {
    type(box(name), value)
  }
  fireEvent.click(screen.getByRole('radio', { name: 'Grams (g)' }))
  type(box('Amount of the label (g)'), '100')
}

describe('the list', () => {
  it('has the foods by name, with their calories per 100 g or ml, and a section of its own', async () => {
    open('/foods')
    await title('Foods')
    expect(await foods()).toEqual([
      'Bread 400\u00a0kcal per 100\u00a0g',
      'Milk 400\u00a0kcal per 100\u00a0ml',
      'Plátano 400\u00a0kcal per 100\u00a0g',
    ])
    expect(link('Foods')).toHaveAttribute('aria-current', 'page')
  })

  it('searches by name only with the button, keeping it in the address', async () => {
    const { router } = open('/foods?page=0')
    await title('Foods')
    type(screen.getByRole('searchbox'), ' mil ')
    expect(asked).toHaveLength(1)
    fireEvent.click(button('Search'))
    await screen.findByText('Foods with “mil” in their name: 1.')
    expect(await foods()).toEqual(['Milk 400\u00a0kcal per 100\u00a0ml'])
    expect(router.state.location.search).toBe('?name=mil')

    fireEvent.click(link('Clear the search'))
    await waitFor(async () => expect(await foods()).toHaveLength(3))
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('shows only the hidden ones at once, and says when a search finds nothing', async () => {
    const { router } = open('/foods?name=bre&page=3')
    await title('Foods')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Only the hidden foods' }))
    await screen.findByText(/^None of your hidden foods has “bre”/)
    expect(router.state.location.search).toBe('?name=bre&active=false')
    type(screen.getByRole('searchbox'), '')
    fireEvent.click(button('Search'))
    await screen.findByRole('heading', { name: 'Hidden foods' })
    expect(await foods()).toEqual(['Old cake 400\u00a0kcal per 100\u00a0g'])
    expect(asked.at(-1)).toBe('/foods?active=false')
  })

  it('has pages, which keep the filters, and opens the last one instead of one that does not exist', async () => {
    pageSize = 1
    const { router } = open('/foods?name=a&page=7')
    await title('Foods')
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?name=a&page=1')
    expect(link('Previous')).toHaveAttribute('href', '/foods?name=a#foods')
  })

  it('says what to do when it is empty, and where the hidden ones are', async () => {
    stored = []
    open('/foods')
    await screen.findByRole('heading', { name: 'Your list is empty' })
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    fireEvent.click(link('See the hidden foods'))
    await screen.findByText('You have no hidden foods.')
  })
})

describe('a food', () => {
  it('shows its label, the same per 100 and its portions, and the way back to the list', async () => {
    open('/foods?name=bre')
    await title('Foods')
    fireEvent.click(link('Bread 400\u00a0kcal per 100\u00a0g'))
    await title('Bread')
    expect(rows()).toEqual([
      'ValuePer 30\u00a0gPer 100\u00a0g',
      'Calories (kcal)120400.0',
      'Protein (g)310.0',
      'Carbohydrates (g)20.568.3',
      'Fat (g)2.58.3',
      'Portion nameAmount (g)',
      '1 slice30',
      '1 loaf500',
    ])
    expect(screen.queryByText(/FoodData Central/)).not.toBeInTheDocument()
    expect(link('Back to the foods')).toHaveAttribute('href', '/foods?name=bre')
  })

  it('shows a label per 100 once', async () => {
    open('/foods/2')
    await title('Milk')
    expect(rows()[0]).toBe('ValuePer 100\u00a0ml')
    expect(screen.getByText(/^It has no portions/)).toBeInTheDocument()
  })

  it('is hidden and shown again, without asking', async () => {
    answerSave = () => {
      stored = [{ ...bread, active: !stored[0].active, version: stored[0].version + 1 }]
      return jsonResponse(200, stored[0])
    }
    open('/foods/1')
    await title('Bread')
    fireEvent.click(button('Hide the food'))
    await title('Bread (hidden)')
    await expectFocus(() => screen.getByText('The food is hidden now.'))
    button('Show the food again').focus()
    fireEvent.click(button('Show the food again'))
    await title('Bread')
    await expectFocus(() => screen.getByText('The food is in your list again.'))
    expect(saves).toEqual([
      { method: 'PATCH', path: '/foods/1/active', body: { active: false, version: 4 } },
      { method: 'PATCH', path: '/foods/1/active', body: { active: true, version: 5 } },
    ])
  })

  it('says when it could not be hidden', async () => {
    answerSave = () => problem(409, 'conflict.version')
    open('/foods/1')
    await title('Bread')
    fireEvent.click(button('Hide the food'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/changed somewhere else/)
  })

  it('has a way back when it does not exist', async () => {
    open('/foods/9')
    await title('Food not found')
    expect(link('Back to the foods')).toHaveAttribute('href', '/foods')
  })
})

describe('the form of a new food', () => {
  it('sends the label as it is typed, and the suggested portion', async () => {
    const { router } = open('/foods/new')
    await title('New food')
    fillLabel()
    expect(portions()).toEqual([])
    type(box('Amount of the label (g)'), '30,5')
    expect(portions()).toEqual([['1 serving', '30,5']])
    expect(screen.getByText(/in kcal, not in kJ/)).toBeInTheDocument()
    fireEvent.click(button('Save'))
    await expectFocus(() => screen.findByText('The food was saved.'))
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/foods',
        body: {
          name: 'Rice',
          unit: 'G',
          amount: 30.5,
          nutrients: { kcal: 120, proteinGrams: 3, carbsGrams: 20.5, fatGrams: 0 },
          portions: [{ name: '1 serving', amount: 30.5 }],
        },
      },
    ])
    expect(router.state.location.pathname).toBe('/foods/1')
  })

  it('suggests nothing for a label per 100, and never after it is removed', async () => {
    open('/foods/new')
    await title('New food')
    fillLabel()
    type(box('Amount of the label (g)'), '100')
    expect(portions()).toEqual([])
    type(box('Amount of the label (g)'), '30')
    fireEvent.click(button('Remove'))
    await expectFocus(() => button('Add a portion'))
    type(box('Amount of the label (g)'), '40')
    expect(portions()).toEqual([])
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves[0]?.body).toMatchObject({ amount: 40, portions: [] }))
  })

  it('never changes a portion that the user wrote, and the suggested one follows the label until then', async () => {
    open('/foods/new')
    await title('New food')
    fireEvent.click(button('Add a portion'))
    await expectFocus(() => inPortion(1).getByRole('textbox', { name: 'Portion name' }))
    type(inPortion(1).getByRole('textbox', { name: 'Portion name' }), '1 cup')
    type(inPortion(1).getByRole('textbox', { name: 'Amount' }), '80')
    type(box('Amount of the label'), '30')
    expect(portions()).toEqual([
      ['1 serving', '30'],
      ['1 cup', '80'],
    ])
    type(box('Amount of the label'), '40')
    expect(portions()[0]).toEqual(['1 serving', '40'])
    type(inPortion(1).getByRole('textbox', { name: 'Portion name' }), '1 bowl')
    type(box('Amount of the label'), '100')
    expect(portions()).toEqual([
      ['1 bowl', '40'],
      ['1 cup', '80'],
    ])
  })

  it('offers to open the food that has the name, also a hidden one', async () => {
    const args = { id: 3, name: 'Old cake', active: false }
    answerSave = () => problem(422, 'food.nameTaken', { args })
    open('/foods/new')
    await title('New food')
    fillLabel({ Name: 'old cake' })
    fireEvent.click(button('Save'))
    await expectFocus(() => box('Name'))
    expect(box('Name')).toHaveAccessibleDescription(/You already have a food called “Old cake”/)
    expect(link('Open the hidden food, to show it again')).toHaveAttribute('href', '/foods/3')
  })

  it.each([
    ['food.kcalTooHigh', 1000, 'Calories (kcal)', /more than 1000 kcal/],
    ['food.nutrientsTooHigh', 110, null, /add up to more than 110 g/],
  ])('shows %s where it belongs', async (code, max, field, text) => {
    answerSave = () => problem(422, code, { args: { max, unit: 'G' } })
    open('/foods/new')
    await title('New food')
    fillLabel()
    fireEvent.click(button('Save'))
    const alert = await screen.findByRole('alert')
    const place = field ? document.getElementById(box(field).getAttribute('aria-describedby') ?? '') : alert
    expect(place).toHaveTextContent(text)
  })

  it('keeps what was typed when the server fails, and asks before leaving', async () => {
    answerSave = () => problem(500, 'server.error')
    open('/foods/new')
    await title('New food')
    fillLabel()
    type(box('Amount of the label (g)'), '30')
    fireEvent.click(button('Save'))
    await screen.findByRole('alert')
    expect(box('Name')).toHaveValue('Rice')
    expect(portions()).toEqual([['1 serving', '30']])
    fireEvent.click(link('Back to the foods'))
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument()
  })
})

describe('the form of a saved food', () => {
  it('changes the order of the portions, keeping the focus, and sends it with the version', async () => {
    open('/foods/1/edit')
    await title('Edit the food')
    expect(button('Save')).toBeDisabled()
    expect(portionButton(1, 'Up')).toBeDisabled()
    fireEvent.click(portionButton(2, 'Up'))
    expect(portions()).toEqual([
      ['1 loaf', '500'],
      ['1 slice', '30'],
    ])
    // It is the first one now, so it can only go down.
    await expectFocus(() => portionButton(1, 'Down'))
    fireEvent.click(portionButton(1, 'Down'))
    expect(button('Save')).toBeDisabled()
    fireEvent.click(portionButton(1, 'Down'))
    fireEvent.click(button('Save'))
    await title('Bread')
    const { name, unit, amount, nutrients, version } = bread
    expect(saves).toEqual([
      {
        method: 'PUT',
        path: '/foods/1',
        body: { name, unit, amount, nutrients, version, portions: bread.portions.toReversed() },
      },
    ])
  })

  it('suggests no portion, because the user can have removed it', async () => {
    stored = [{ ...bread, portions: [] }]
    open('/foods/1/edit')
    await title('Edit the food')
    expect(portions()).toEqual([])
  })

  it('keeps the error of a portion in its line when the order changes', async () => {
    const tooBig = { code: 'DecimalMax', message: '', args: { value: '5000', inclusive: true } }
    answerSave = () => problem(400, 'request.validation', { errors: { 'portions[1].amount': tooBig } })
    open('/foods/1/edit')
    await title('Edit the food')
    type(amountOf(2), '6000')
    fireEvent.click(button('Save'))
    await expectFocus(() => amountOf(2))
    expect(amountOf(2)).toHaveAccessibleDescription('Must be 5000 or less.')
    fireEvent.click(portionButton(2, 'Up'))
    expect(amountOf(1)).toHaveAccessibleDescription('Must be 5000 or less.')
    expect(amountOf(2)).toBeValid()
  })

  it('shows a repeated portion in the last one with that name, also while it is corrected', async () => {
    answerSave = () => problem(422, 'food.portionRepeated', { args: { name: '1 SLICE' } })
    open('/foods/1/edit')
    await title('Edit the food')
    type(nameOf(2), '1 SLICE ')
    fireEvent.click(button('Save'))
    await expectFocus(() => nameOf(2))
    type(nameOf(2), '1 big slice')
    expect(nameOf(2)).toHaveAccessibleDescription(/^Two portions are called/)
    expect(nameOf(1)).toBeValid()
  })

  it('says why the unit cannot change', async () => {
    answerSave = () => problem(422, 'food.unitInUse', { args: { unit: 'G' } })
    open('/foods/1/edit')
    await title('Edit the food')
    fireEvent.click(screen.getByRole('radio', { name: 'Milliliters (ml)' }))
    fireEvent.click(button('Save'))
    await waitFor(() =>
      expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription(/its unit cannot change/),
    )
  })

  it('shows the latest data after a conflict, with what was typed', async () => {
    answerSave = () => {
      stored = [{ ...bread, name: 'White bread', portions: [], version: 5 }]
      return problem(409, 'conflict.version')
    }
    open('/foods/1/edit')
    await title('Edit the food')
    type(box('Calories (kcal)'), '125')
    fireEvent.click(button('Save'))
    await screen.findByRole('alert')
    await waitFor(() => expect(box('Name')).toHaveValue('White bread'))
    expect(box('Calories (kcal)')).toHaveValue('125')
    expect(portions()).toEqual([])
    answerSave = () => jsonResponse(200, stored[0])
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves[1]?.body).toMatchObject({ name: 'White bread', version: 5 }))
  })

  it('has up to 30 portions', async () => {
    const many = Array.from({ length: 29 }, (_, index) => ({ name: `Size ${index}`, amount: index + 1 }))
    stored = [{ ...bread, portions: many }]
    open('/foods/1/edit')
    await title('Edit the food')
    fireEvent.click(button('Add a portion'))
    expect(portions()).toHaveLength(30)
    expect(screen.queryByRole('button', { name: 'Add a portion' })).not.toBeInTheDocument()
    expect(screen.getByText('A food can have up to 30 portions.')).toBeInTheDocument()
  })
})

describe('a food of the USDA', () => {
  it('says where it comes from', async () => {
    open('/foods/4')
    await title('Plátano')
    expect(screen.getByText('Banana, raw')).toBeInTheDocument()
    expect(link('U.S. Department of Agriculture, FoodData Central')).toHaveAttribute(
      'href',
      'https://fdc.nal.usda.gov',
    )
  })

  it('only changes its name and its portions, and the rest goes back as it came', async () => {
    open('/foods/4/edit')
    await title('Edit the food')
    expect(screen.getAllByRole('textbox')).toEqual([box('Name')])
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.getByText(/comes from the USDA, so its numbers cannot change/)).toBeInTheDocument()
    fireEvent.click(button('Add a portion'))
    type(box('Portion name'), '1 piece')
    type(box('Amount (g)'), '120')
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves).toHaveLength(1))
    const { name, unit, amount, nutrients, version } = banana
    expect(saves[0].body).toEqual({
      name,
      unit,
      amount,
      nutrients,
      version,
      portions: [{ name: '1 piece', amount: 120 }],
    })
  })
})
