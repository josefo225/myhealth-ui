import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, today, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import { answerSkinfolds } from '../test/skinfolds.ts'
import { answerRecords, problem } from '../test/records.ts'
import { answerWeights, inventComposition, machines } from '../test/weights.ts'
import type { Weight } from '../weights/types.ts'
import type { Composition, Machine } from './types.ts'

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days)

function result(id: number, days: number, more: Partial<Composition> = {}): Weight {
  const composition = inventComposition(more)
  return { id, date: daysAgo(days), kilos: 80, bmi: 26.1, composition, version: 3 }
}

const onlyWeight = (id: number, days: number): Weight => ({ ...result(id, days), composition: null })

const percents = (fat: number, more: Partial<Composition['percents']> = {}) => ({
  ...inventComposition().percents,
  fat,
  ...more,
})

/** The backend. */
let stored: Weight[]
let mine: Machine[]
let answerSave: () => Response
let saves: { method: string; path: string; body: Record<string, unknown> }[]

beforeEach(async () => {
  stored = [result(1, 5), onlyWeight(2, 10)]
  mine = ['INBODY']
  saves = []
  answerSave = () => jsonResponse(200, stored[0])
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method !== 'GET') {
      const body = JSON.parse(String(init?.body))
      saves.push({ method: String(init?.method), path: url.pathname.replace('/api/v1', ''), body })
      return answerSave()
    }
    if (url.pathname.endsWith('/machines')) {
      return jsonResponse(200, machines)
    }
    if (url.pathname.endsWith('/tape-measures')) {
      return answerRecords([], url, 'tapeMeasure.notFound')
    }
    if (url.pathname.includes('/skinfold')) {
      return answerSkinfolds([], url)
    }
    if (url.pathname.includes('/weights')) {
      return answerWeights(stored, url)
    }
    // The profile, and a goal that exists.
    return jsonResponse(200, { machines: mine, skinfoldMethods: [], tapeMeasures: false, version: 0 })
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
const inGroup = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('textbox', { name })
const option = (name: string) => screen.getByRole('radio', { name })
const button = (name: string) => screen.getByRole('button', { name })
const link = (name: string | RegExp) => screen.getByRole('link', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const rows = () => screen.getAllByRole('row').map((row) => row.textContent)
const labels = () =>
  Array.from(document.querySelectorAll('fieldset:not([role]) label'), (label) => label.textContent)
const tabs = () => screen.queryByRole('navigation', { name: 'Body' })

describe('the tabs of Body', () => {
  it('are not there for who only uses the weight', async () => {
    mine = []
    stored = [onlyWeight(2, 10)]
    open('/body')

    await title('Weight')
    expect(tabs()).not.toBeInTheDocument()
  })

  it.each([
    ['a machine in the profile', ['INBODY'] as Machine[], []],
    ['only a history', [], [result(1, 5)]],
  ])('show the machines with %s', async (_, profile, weights) => {
    mine = profile
    stored = weights
    open('/body')

    fireEvent.click(await screen.findByRole('link', { name: 'Machines' }))
    await title('Machines')
    expect(link('Machines')).toHaveAttribute('aria-current', 'page')
  })
})

describe('the form of a weight', () => {
  it('shows nothing of the machines without one', async () => {
    mine = []
    open('/body/weights/new')

    await title('New weight')
    expect(screen.queryByText(/machine/i)).not.toBeInTheDocument()
  })

  it('saves the result with the weight, with the fields of the machine in its order', async () => {
    const { router } = open('/body/weights/new')
    await title('New weight')
    fireEvent.click(button('Add the machine’s result'))

    const parts = ['Left arm (kg)', 'Right arm (kg)', 'Trunk (kg)', 'Left leg (kg)', 'Right leg (kg)']
    expect(labels()).toEqual(
      [
        'Water (L)',
        'Protein (kg)',
        'Minerals (kg)',
        'Fat (kg)',
        'Muscle (kg)',
        'Waist-hip ratio',
        'Visceral fat level',
        'Resting calories (kcal)',
      ].concat(parts, parts),
    )
    expect(box('Fat (kg)')).toBeRequired()
    expect(screen.getByText(/they don’t change your calorie target/)).toBeInTheDocument()

    type(box('Weight (kg)'), '80')
    type(box('Fat (kg)'), '16,10')
    type(inGroup('Lean mass of each part', 'Left arm (kg)'), '3.1')
    fireEvent.click(button('Save'))

    await expectFocus(() => screen.getByText('The weight was saved.'))
    expect(router.state.location.pathname).toBe('/body')
    expect(saves[0].body.composition).toMatchObject({
      machine: 'INBODY',
      fatKilos: 16.1,
      leanLeftArmKilos: 3.1,
      fatLeftArmKilos: null,
      waterLiters: null,
    })
    expect(saves[0].body.composition).not.toHaveProperty('fatPercent')
  })

  it('can leave the result out, and what was typed comes back with it', async () => {
    open('/body/weights/new')
    await title('New weight')
    fireEvent.click(button('Add the machine’s result'))
    type(box('Weight (kg)'), '80')
    type(box('Fat (kg)'), '16')
    fireEvent.click(button('Save only the weight'))
    expect(screen.queryByRole('textbox', { name: 'Fat (kg)' })).not.toBeInTheDocument()
    fireEvent.click(button('Add the machine’s result'))
    expect(box('Fat (kg)')).toHaveValue('16')

    fireEvent.click(button('Save only the weight'))
    fireEvent.click(button('Save'))
    await screen.findByText('The weight was saved.')
    expect(saves[0].body.composition).toBeNull()
  })

  it('asks for the machine first when there are several, in the order of the list', async () => {
    mine = ['OTHER', 'INBODY']
    open('/body/weights/new')
    await title('New weight')
    fireEvent.click(button('Add the machine’s result'))

    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'INBODY',
      'OTHER',
    ])
    expect(labels()).toEqual([])

    fireEvent.click(option('Another machine'))
    expect(labels()).toEqual(['Fat (%)', 'Fat (kg)', 'Water (L)', 'Waist-hip ratio'])
    expect(screen.getByText(/If both have a number, the percentage is used/)).toBeInTheDocument()
  })

  it('says which values another machine does not have, never sends them, and gives them back', async () => {
    mine = ['INBODY', 'SMARTBODY']
    open('/body/machines/new')
    await title('New result')
    fireEvent.click(option('InBody'))
    type(box('Weight (kg)'), '80')
    type(box('Fat (kg)'), '16')
    type(box('Protein (kg)'), '13,4')
    type(inGroup('Fat of each part', 'Trunk (kg)'), '8')

    fireEvent.click(option('SmartBody'))
    expect(
      screen.getByText(
        /^SmartBody doesn’t have these values.+: Protein \(kg\): 13,4; Fat, trunk \(kg\): 8\./,
      ),
    ).toBeInTheDocument()
    expect(box('Fat (kg)')).toHaveValue('16')

    fireEvent.click(option('InBody'))
    expect(screen.queryByText(/doesn’t have these values/)).not.toBeInTheDocument()
    expect(box('Protein (kg)')).toHaveValue('13,4')

    fireEvent.click(option('SmartBody'))
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves).toHaveLength(1))
    expect(saves[0].body.composition).toMatchObject({ machine: 'SMARTBODY', fatKilos: 16 })
    expect(saves[0].body.composition).not.toHaveProperty('proteinKilos')
  })

  it('brings a whole result to a day that already has a weight', async () => {
    open('/body/machines/new')
    await title('New result')
    type(box('Weight (kg)'), '80.4')
    type(box('Fat (kg)'), '16')
    answerSave = () => problem(422, 'weight.dateTaken', { args: { date: daysAgo(10) } })
    fireEvent.click(button('Save'))
    fireEvent.click(await screen.findByRole('link', { name: 'Open that day with what you typed' }))

    await title('Edit the result')
    expect(box('Weight (kg)')).toHaveValue('80.4')
    expect(box('Fat (kg)')).toHaveValue('16')

    answerSave = () => {
      stored[1] = result(2, 10)
      return jsonResponse(200, stored[1])
    }
    fireEvent.click(button('Save'))
    await title(`Result of ${formatDate(daysAgo(10))}`)
    expect(saves[1]).toMatchObject({ method: 'PUT', path: '/weights/2', body: { kilos: 80.4, version: 3 } })
  })

  it.each([
    [
      'weight.partTooHeavy',
      { field: 'waterLiters', max: 80 },
      'Water (L)',
      /More than the whole weight \(80\skg\)/,
    ],
    ['weight.fatMissing', {}, 'Fat (%)', /Type the fat, in kilos or as a percentage/],
  ])('shows %s next to its field', async (code, args, field, text) => {
    mine = ['OTHER']
    open('/body/machines/new')
    await title('New result')
    type(box('Weight (kg)'), '80')
    answerSave = () => problem(422, code, { args })
    fireEvent.click(button('Save'))

    await screen.findByRole('alert')
    await expectFocus(() => box(field))
    expect(box(field)).toHaveAccessibleDescription(text)
  })

  it('shows the limits of a value next to its field', async () => {
    open('/body/machines/new')
    await title('New result')
    type(box('Weight (kg)'), '80')
    type(box('Fat (kg)'), '16')
    type(box('Waist-hip ratio'), '9')
    const waistHipRatio = { code: 'DecimalMax', message: 'English', args: { value: '2' } }
    answerSave = () =>
      problem(400, 'request.validation', { errors: { 'composition.waistHipRatio': waistHipRatio } })
    fireEvent.click(button('Save'))

    await screen.findByRole('alert')
    await expectFocus(() => box('Waist-hip ratio'))
    expect(box('Waist-hip ratio')).toHaveAccessibleDescription(/Must be 2 or less\./)
  })
})

describe('correcting a result', () => {
  it('sends every saved value, also one that the machine does not print', async () => {
    stored[0] = result(1, 5, { waterLiters: 46.2, fatFreeKilos: 63.9 })
    open('/body/machines/1/edit')
    await title('Edit the result')
    expect(box('Fat-free mass (kg)')).toHaveValue('63.9')
    expect(button('Save')).toBeDisabled()

    type(box('Water (L)'), '46')
    fireEvent.click(button('Save'))

    await title(`Result of ${formatDate(daysAgo(5))}`)
    await expectFocus(() => screen.getByText('The result was saved.'))
    expect(saves[0].body).toMatchObject({
      version: 3,
      composition: { machine: 'INBODY', fatKilos: 16.1, waterLiters: 46, fatFreeKilos: 63.9 },
    })
  })

  it('works with a machine that is turned off, which cannot get new results', async () => {
    mine = []
    open('/body/machines')
    await title('Machines')
    expect(screen.queryByRole('link', { name: 'New result' })).not.toBeInTheDocument()

    fireEvent.click(link(/^Last result: /))
    await title(`Result of ${formatDate(daysAgo(5))}`)
    fireEvent.click(link('Edit the result'))
    await title('Edit the result')
    expect(box('Fat (kg)')).toHaveValue('16.1')
  })

  it('keeps what was typed when the result is removed somewhere else', async () => {
    open('/body/weights/1')
    await title('Edit the weight')
    type(box('Fat (kg)'), '15')
    answerSave = () => {
      stored[0] = { ...onlyWeight(1, 5), version: 4 }
      return problem(409, 'conflict.version')
    }
    fireEvent.click(button('Save'))

    expect(await screen.findByRole('alert')).toHaveTextContent('What you typed is still here')
    expect(box('Fat (kg)')).toHaveValue('15')
  })
})

describe('the page of a result', () => {
  const complete = {
    waterLiters: 46.2,
    proteinKilos: 13.4,
    mineralKilos: 4.3,
    muscleKilos: 36,
    restingKcal: 1750.5,
    leanTrunkKilos: 27.1,
    percents: { fat: 20.1, fatFree: 79.9, water: 57.8, protein: 16.8, mineral: 5.4, muscle: 45 },
  }

  it('adds up the parts, with the muscle apart', async () => {
    stored[0] = result(1, 5, { ...complete, addsUp: true })
    open('/body/machines/1')

    const sum = within(await screen.findByRole('table', { name: 'Where the weight is' }))
    expect(sum.getAllByRole('row').map((row) => row.textContent)).toEqual([
      'ValueAmount% of weight',
      'Water46.20\u00a0L57.8',
      'Protein13.40\u00a0kg16.8',
      'Minerals4.30\u00a0kg5.4',
      'Fat16.10\u00a0kg20.1',
      'Weight80.00\u00a0kg',
    ])
    const inside = within(screen.getByRole('table', { name: 'Muscle and fat-free mass' }))
    expect(inside.getAllByRole('row')).toHaveLength(2)
    expect(screen.getByText(/they don’t change your calorie target/)).toBeInTheDocument()
    expect(screen.getByText('1750.5')).toBeInTheDocument()
    const parts = within(screen.getByRole('table', { name: 'Parts of the body' }))
    expect(parts.getAllByRole('row')[1]).toHaveTextContent('Trunk27.10–')
  })

  it('has no total when they do not add up', async () => {
    stored[0] = result(1, 5, complete)
    open('/body/machines/1')

    const values = within(await screen.findByRole('table', { name: 'Values' }))
    expect(values.queryByText('Weight')).not.toBeInTheDocument()
  })

  it('only needs the fat', async () => {
    open('/body/machines/1')

    await title(`Result of ${formatDate(daysAgo(5))}`)
    expect(rows()).toEqual(['ValueAmount% of weight', 'Fat16.10\u00a0kg20.1'])
  })

  it('removes only the result, after asking', async () => {
    open('/body/machines')
    fireEvent.click(await screen.findByRole('link', { name: /^Last result: / }))
    await title(`Result of ${formatDate(daysAgo(5))}`)
    fireEvent.click(button('Remove the machine’s result'))
    const dialog = screen.getByRole('dialog', { name: 'Remove the machine’s result?' })
    expect(dialog).toHaveAccessibleDescription(/^The weight of 80\skg stays\./)
    expect(saves).toEqual([])
    answerSave = () => {
      stored[0] = onlyWeight(1, 5)
      return jsonResponse(200, stored[0])
    }
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove the machine’s result' }))

    await expectFocus(() => screen.getByText(/^The machine’s result was removed\./))
    expect(saves).toEqual([
      {
        method: 'PUT',
        path: '/weights/1',
        body: { date: daysAgo(5), kilos: 80, composition: null, version: 3 },
      },
    ])
  })

  it('has a way back to the results when it does not exist', async () => {
    open('/body/machines/99')

    await title('Weight not found')
    expect(link('Back to the results')).toHaveAttribute('href', '/body/machines')
  })
})

describe('the history', () => {
  it('shows the form without a history', async () => {
    stored = [onlyWeight(2, 10)]
    const { router } = open('/body/machines')
    await title('Machines')
    type(box('Weight (kg)'), '80')
    type(box('Fat (kg)'), '16')
    answerSave = () => {
      stored = [result(7, 0), ...stored]
      return jsonResponse(201, stored[0])
    }
    fireEvent.click(button('Save'))

    await title(`Result of ${formatDate(today())}`)
    expect(router.state.location.pathname).toBe('/body/machines/7')
  })

  it('leads to the profile without a history and without machines', async () => {
    mine = []
    stored = []
    open('/body/machines')

    expect(await screen.findByRole('link', { name: 'Choose the machines' })).toHaveAttribute(
      'href',
      '/more/profile',
    )
  })
})

const day = (days: number) => formatDate(daysAgo(days))
const cards = () =>
  screen
    .getAllByRole('listitem')
    .flatMap((item) => within(item).queryAllByRole('link'))
    .map((card) => card.getAttribute('aria-label'))
const paths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('figure path'), (path) => path.getAttribute('d') ?? '')
/** How many results each line joins: its path starts with the first one twice. */
const joined = (container: HTMLElement) => paths(container).map((path) => path.split('L').length - 1)

describe('the cards', () => {
  beforeEach(() => {
    stored = [
      result(1, 5, { percents: percents(20.1), visceralFatLevel: 7 }),
      result(3, 9, { percents: percents(21, { water: 55.5 }), waterLiters: 44.4, fatTrunkKilos: 8.1 }),
      result(4, 200, { percents: percents(22), waistHipRatio: 0.9, leanTrunkKilos: 25, fatTrunkKilos: 9 }),
      onlyWeight(2, 1),
    ]
  })

  it('show each value that some result has, the fat first, with its latest number and day', async () => {
    open('/body/machines')
    await title('Machines')

    expect(cards()).toEqual([
      `Fat, 20.1\u00a0%, ${day(5)}`,
      `Water, 55.5\u00a0%, ${day(9)}`,
      `Visceral fat level, 7, ${day(5)}`,
      `Waist-hip ratio, 0.9, ${day(200)}`,
      `Trunk, Lean: –, Fat: 8.10\u00a0kg, ${day(9)}`,
    ])
    // The day is only written when it isn't the one of the last result.
    expect(link(/^Fat, /)).not.toHaveTextContent(day(5))
    expect(link(/^Water, /)).toHaveTextContent(day(9))
    expect(link(/^Trunk, /).querySelectorAll('path')).toHaveLength(2)
    expect(link(`Last result: ${day(5)}, InBody, 80\u00a0kg`)).toHaveAttribute('href', '/body/machines/1')
  })

  it('come with the way to add a result, or with why there is none', async () => {
    open('/body/machines')
    await title('Machines')
    expect(link('New result')).toHaveAttribute('href', '/body/machines/new')
    expect(screen.queryByText(/first choose your machines/)).not.toBeInTheDocument()

    cleanup()
    mine = []
    open('/body/machines')
    await title('Machines')
    expect(screen.queryByRole('link', { name: 'New result' })).not.toBeInTheDocument()
    expect(screen.getByText(/first choose your machines in the profile/)).toBeInTheDocument()
    expect(link('Choose the machines')).toHaveAttribute('href', '/more/profile')
    expect(cards()).toHaveLength(5)
  })

  it('change between the percentage and the amount, except the ones without a percentage', async () => {
    const { router } = open('/body/machines')
    await title('Machines')
    fireEvent.click(link('kg'))

    await waitFor(() => expect(router.state.location.search).toBe('?unit=amount'))
    expect(cards().slice(0, 3)).toEqual([
      `Fat, 16.10\u00a0kg, ${day(5)}`,
      `Water, 44.40\u00a0L, ${day(9)}`,
      `Visceral fat level, 7, ${day(5)}`,
    ])
    expect(link('kg')).toHaveAttribute('aria-current', 'true')
  })

  it('stay when the chosen time has none of their values, and say it', async () => {
    const { router } = open('/body/machines')
    await title('Machines')
    expect(link('1 year')).toHaveAttribute('aria-current', 'true')
    expect(screen.queryByText('There are no values in this time.')).not.toBeInTheDocument()
    fireEvent.click(link('3 months'))

    await waitFor(() => expect(router.state.location.search).toBe('?range=months'))
    expect(cards()).toHaveLength(5)
    expect(link(/^Waist-hip ratio, /)).toHaveTextContent('There are no values in this time.')
    expect(link(/^Waist-hip ratio, /)).toHaveAccessibleName(/There are no values in this time\.$/)
    expect(link(/^Fat, /).querySelector('path')).toBeInTheDocument()
  })

  it('read a whole year of daily results, more than one page of the API', async () => {
    stored = Array.from({ length: 150 }, (_, index) => result(index, index))
    stored[149] = result(149, 149, { waistHipRatio: 0.9 })
    open('/body/machines')
    await title('Machines')

    expect(cards()).toEqual([`Fat, 20.1\u00a0%, ${day(0)}`, `Waist-hip ratio, 0.9, ${day(149)}`])
  })

  it('also show results that are all older than a year', async () => {
    stored = [result(1, 500)]
    open('/body/machines')
    await title('Machines')

    expect(cards()).toEqual([`Fat, 20.1\u00a0%, ${day(500)}, There are no values in this time.`])
    expect(screen.queryByRole('heading', { name: 'Parts of the body' })).not.toBeInTheDocument()
  })
})

describe('the history of a value', () => {
  beforeEach(() => {
    stored = [
      result(1, 5, { muscleKilos: 36, percents: percents(20, { muscle: 45 }) }),
      result(3, 9),
      result(4, 12, { muscleKilos: 35, percents: percents(22, { muscle: 43.8 }) }),
      onlyWeight(2, 10),
    ]
  })

  it('opens from its card with the time and the unit, which can change there, and goes back with them', async () => {
    const { router, container } = open('/body/machines?range=months&unit=amount')
    fireEvent.click(await screen.findByRole('link', { name: /^Muscle, / }))

    await title('Muscle')
    expect(router.state.location.pathname).toBe('/body/machines/history/muscle')
    expect(screen.getByText(/^2 values, from 35\skg on .+ to 36\skg on /)).toBeInTheDocument()
    // One line joins the results around the one without it, which has no point and is never 0.
    expect(paths(container)[0]).toMatch(/^M[^M]+$/)
    expect(joined(container)).toEqual([2])
    expect(container.querySelectorAll('figure circle')).toHaveLength(2)
    expect(rows().slice(0, 3)).toEqual([
      'DateMachineMuscle (kg)',
      `${formatDate(daysAgo(5))}InBody36.00`,
      `${formatDate(daysAgo(9))}InBody–`,
    ])

    fireEvent.click(link('%'))
    expect(await screen.findByText(/^2 values, from 43\.8\s% on .+ to 45\s% on /)).toBeInTheDocument()
    expect(rows()[1]).toBe(`${formatDate(daysAgo(5))}InBody45.0`)
    fireEvent.click(link('Back to the results'))
    await title('Machines')
    expect(router.state.location.search).toBe('?range=months')
  })

  it('has two lines and two columns for a part of the body, in kilos', async () => {
    stored[0] = result(1, 5, { leanTrunkKilos: 25, fatTrunkKilos: 8 })
    stored[1] = result(3, 9, { fatTrunkKilos: 8.2 })
    stored[2] = result(4, 12, { leanTrunkKilos: 24.5, fatTrunkKilos: 8.4 })
    const { container } = open('/body/machines/history/trunk')
    await title('Trunk')

    expect(screen.getByText(/^Lean mass: 2 values, from 24\.5\skg/)).toBeInTheDocument()
    expect(screen.getByText(/^Fat: 3 values, from 8\.4\skg/)).toBeInTheDocument()
    // Only one of them lacks the result in the middle.
    expect(paths(container).every((path) => /^M[^M]+$/.test(path))).toBe(true)
    expect(joined(container)).toEqual([2, 3])
    expect(container.querySelector('figure ul')).toHaveTextContent('Lean massFat')
    expect(rows().slice(0, 2)).toEqual([
      'DateMachineLean mass (kg)Fat (kg)',
      `${formatDate(daysAgo(5))}InBody25.008.00`,
    ])
    expect(screen.queryByRole('link', { name: '%' })).not.toBeInTheDocument()
  })

  it('is where a result goes back to, also after correcting and removing it', async () => {
    stored = Array.from({ length: 25 }, (_, index) => result(index + 1, index, { waterLiters: 45 }))
    const { router } = open('/body/machines/history/water?unit=amount&page=1')
    const address = () => router.state.location.pathname + router.state.location.search
    await title('Water')
    const open21 = async () => {
      fireEvent.click(link(formatDate(daysAgo(20))))
      await title(`Result of ${formatDate(daysAgo(20))}`)
    }
    await open21()
    fireEvent.click(link('Back to the history'))
    await title('Water')
    expect(address()).toBe('/body/machines/history/water?unit=amount&page=1')

    await open21()
    fireEvent.click(link('Edit the result'))
    await title('Edit the result')
    type(box('Water (L)'), '46')
    fireEvent.click(button('Save'))
    await screen.findByText('The result was saved.')
    fireEvent.click(link('Back to the history'))
    await title('Water')
    expect(address()).toBe('/body/machines/history/water?unit=amount&page=1')

    await open21()
    answerSave = () => {
      stored[20] = onlyWeight(21, 20)
      return jsonResponse(200, stored[20])
    }
    fireEvent.click(button('Remove the machine’s result'))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove the machine’s result' }),
    )
    await expectFocus(() => screen.getByText(/^The machine’s result was removed\./))
    expect(address()).toBe('/body/machines/history/water?unit=amount&page=1&done=removed')
  })

  it('opens the page of the machines when there are no results left', async () => {
    stored = [onlyWeight(2, 10)]
    const { router } = open('/body/machines/history/water?page=1&done=removed')

    await title('Machines')
    expect(screen.getByText(/^The machine’s result was removed\./)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/body/machines')
  })

  it.each(['/nothing', ''])('does not exist for "%s"', async (value) => {
    open(`/body/machines/history${value}`)

    expect(await title('Page not found')).toBeInTheDocument()
  })

  it('marks where the machine changes, and says it', async () => {
    stored = [result(1, 5, { machine: 'SMARTBODY' }), result(3, 9), result(4, 12)]
    const { container } = open('/body/machines/history/fat')

    expect(
      await screen.findByText(
        `Vertical dashed line: the machine changes (${formatDate(daysAgo(5))}, from InBody to SmartBody). Two machines give different numbers, so a jump there may not be a real change.`,
      ),
    ).toBeInTheDocument()
    expect(container.querySelectorAll('figure [class*=change]')).toHaveLength(1)
  })

  it('only counts many changes', async () => {
    stored = Array.from({ length: 6 }, (_, index) =>
      result(index, index, { machine: index % 2 ? 'OTHER' : 'INBODY' }),
    )
    open('/body/machines/history/fat')

    expect(await screen.findByText(/the machine changes 5 times/)).toBeInTheDocument()
  })
})
