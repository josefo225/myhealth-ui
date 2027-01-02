import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, today, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import { answerRecords, problem } from '../test/records.ts'
import { TAPE_FIELDS, type TapeField, type TapeRecord } from './types.ts'

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days)
const day = (days: number) => formatDate(daysAgo(days))

const noMeasures: TapeRecord['measures'] = {
  waistCm: null,
  hipsCm: null,
  neckCm: null,
  shouldersCm: null,
  chestCm: null,
  leftArmCm: null,
  rightArmCm: null,
  leftForearmCm: null,
  rightForearmCm: null,
  leftThighCm: null,
  rightThighCm: null,
  leftCalfCm: null,
  rightCalfCm: null,
}

const record = (
  id: number,
  days: number,
  measures: Partial<Record<TapeField, number>>,
  waistHipRatio: number | null = null,
): TapeRecord => ({
  id,
  date: daysAgo(days),
  measures: { ...noMeasures, ...measures },
  waistHipRatio,
  version: 3,
})

/** The backend. */
let stored: TapeRecord[]
let uses: boolean
let answerSave: () => Response
let saves: { method: string; path: string; body: Record<string, unknown> | null }[]

beforeEach(async () => {
  stored = [record(1, 5, { waistCm: 85.5, hipsCm: 98 }, 0.87)]
  uses = true
  saves = []
  answerSave = () => jsonResponse(200, stored[0])
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method !== 'GET') {
      const body = init?.body ? JSON.parse(String(init.body)) : null
      saves.push({ method: String(init?.method), path: url.pathname.replace('/api/v1', ''), body })
      return answerSave()
    }
    if (url.pathname.includes('/tape-measures')) {
      return answerRecords(stored, url, 'tapeMeasure.notFound')
    }
    if (/weights|skinfolds/.test(url.pathname)) {
      return answerRecords([], url, '')
    }
    return jsonResponse(200, { machines: [], skinfoldMethods: [], tapeMeasures: uses, version: 0 })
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
const inPair = (pair: string, side: string) =>
  within(screen.getByRole('group', { name: pair })).getByRole('textbox', { name: `${side} (cm)` })
const button = (name: string) => screen.getByRole('button', { name })
const link = (name: string | RegExp) => screen.getByRole('link', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const rows = () => screen.getAllByRole('row').map((row) => row.textContent)
const cards = () =>
  screen
    .getAllByRole('listitem')
    .flatMap((item) => within(item).queryAllByRole('link'))
    .map((card) => card.getAttribute('aria-label'))
    .filter((name) => name?.includes('cm'))

describe('the tab of Body', () => {
  it('is not there without the tape in the profile and without a history', async () => {
    uses = false
    stored = []
    open('/body')
    await title('Weight')
    expect(screen.queryByRole('navigation', { name: 'Body' })).not.toBeInTheDocument()
  })

  it.each([
    ['the tape in the profile', true, 0],
    ['only a history', false, 1],
  ])('is there with %s', async (_, profile, count) => {
    uses = profile
    stored = stored.slice(0, count)
    open('/body')
    fireEvent.click(await screen.findByRole('link', { name: 'Tape measures' }))
    await title('Tape measures')
    expect(link('Tape measures')).toHaveAttribute('aria-current', 'page')
  })
})

describe('the form', () => {
  it('asks for everything in its order, and saves only one side of a pair', async () => {
    stored = []
    const { router } = open('/body/tape-measures')
    await screen.findByRole('heading', { name: 'Add your first tape measures' })
    const boxes = screen.getAllByRole('textbox')
    expect(boxes.map((input) => input.getAttribute('name'))).toEqual(
      TAPE_FIELDS.map((field) => `measures.${field}`),
    )
    expect(boxes.filter((input) => input.hasAttribute('required'))).toEqual([])
    expect(screen.getByRole('group', { name: 'Arms' })).toHaveAccessibleDescription(/^Relaxed, never flexed/)
    expect(box('Waist (cm)')).toHaveAccessibleDescription(/^Halfway between your lowest rib/)

    type(inPair('Arms', 'Left'), '32,5')
    answerSave = () => {
      stored = [record(7, 0, { leftArmCm: 32.5 })]
      return jsonResponse(201, stored[0])
    }
    fireEvent.click(button('Save'))

    await expectFocus(() => screen.getByText('The tape measures were saved.'))
    expect(router.state.location.pathname).toBe('/body/tape-measures/7')
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/tape-measures',
        body: { date: today(), measures: { ...noMeasures, leftArmCm: 32.5 } },
      },
    ])
  })

  it('shows an error of the API next to its measure, and in the form when there is none', async () => {
    open('/body/tape-measures/1/edit')
    await title('Edit the tape measures')
    type(inPair('Thighs', 'Right'), '400')
    const args = { value: '300', inclusive: true }
    answerSave = () =>
      problem(400, 'request.validation', {
        errors: { 'measures.rightThighCm': { code: 'DecimalMax', message: 'x', args } },
      })
    fireEvent.click(button('Save'))
    await expectFocus(() => inPair('Thighs', 'Right'))
    expect(screen.getByText('Must be 300 or less.')).toBeInTheDocument()

    answerSave = () => problem(422, 'tapeMeasure.empty')
    for (const input of screen.getAllByRole('textbox')) {
      type(input, '')
    }
    fireEvent.click(button('Save'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Type at least one measure.'))
    expect(saves[1]).toMatchObject({ method: 'PUT', body: { measures: noMeasures, version: 3 } })
  })

  it('opens a day that already has a record with what was typed', async () => {
    stored = [record(2, 0, { waistCm: 80 }), record(1, 5, { waistCm: 85.5, neckCm: 38 })]
    const { router } = open('/body/tape-measures/new')
    await title('New tape measures')
    type(screen.getByLabelText('Date'), daysAgo(5))
    type(box('Waist (cm)'), '84')
    answerSave = () => problem(422, 'tapeMeasure.dateTaken', { args: { date: daysAgo(5) } })
    fireEvent.click(button('Save'))

    fireEvent.click(await screen.findByRole('link', { name: 'Open that day with what you typed' }))
    await title('Edit the tape measures')
    expect(router.state.location.pathname).toBe(`/body/tape-measures/on/${daysAgo(5)}`)
    expect(box('Waist (cm)')).toHaveValue('84')
    // Not typed: what the day has stays.
    expect(box('Neck (cm)')).toHaveValue('38')
    expect(screen.getByText(/nothing is saved yet/)).toBeInTheDocument()
  })

  it('keeps what was typed after a conflict', async () => {
    open('/body/tape-measures/1/edit')
    await title('Edit the tape measures')
    type(box('Waist (cm)'), '84')
    answerSave = () => {
      stored = [{ ...record(1, 5, { waistCm: 85.5, hipsCm: 97 }), version: 4 }]
      return problem(409, 'conflict.version')
    }
    fireEvent.click(button('Save'))
    expect(await screen.findByText(/What you typed is still here/)).toBeInTheDocument()
    expect(box('Waist (cm)')).toHaveValue('84')
    expect(box('Hips (cm)')).toHaveValue('97')
  })

  it('leads to the profile when the tape is turned off', async () => {
    uses = false
    open('/body/tape-measures/new')
    expect(await screen.findByRole('link', { name: 'Open the profile' })).toHaveAttribute(
      'href',
      '/more/profile',
    )
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})

describe('a record', () => {
  it('shows only its measures, and the ratio as a number', async () => {
    open('/body/tape-measures/1')
    await title(`Tape measures of ${day(5)}`)
    expect(rows()).toEqual(['Measurecm', 'Waist85.5', 'Hips98.0'])
    expect(screen.getByText('Waist-hip ratio: 0.87')).toBeInTheDocument()
  })

  it('says nothing of the ratio without the hips', async () => {
    stored = [record(1, 5, { waistCm: 85.5 })]
    open('/body/tape-measures/1')
    await title(`Tape measures of ${day(5)}`)
    expect(screen.queryByText(/ratio/)).not.toBeInTheDocument()
  })

  it('can be corrected and deleted with the tape turned off', async () => {
    uses = false
    const { router } = open('/body/tape-measures/history/waist?range=months')
    fireEvent.click(await screen.findByRole('link', { name: day(5) }))
    await title(`Tape measures of ${day(5)}`)
    fireEvent.click(link('Edit the tape measures'))
    await title('Edit the tape measures')
    expect(box('Waist (cm)')).toHaveValue('85.5')
    fireEvent.click(link('Back to the history'))
    fireEvent.click(await screen.findByRole('link', { name: day(5) }))
    await title(`Tape measures of ${day(5)}`)

    stored.push(record(2, 9, { waistCm: 86 }))
    answerSave = () => {
      stored = [stored[1]]
      return new Response(null, { status: 204 })
    }
    fireEvent.click(button('Delete the tape measures'))
    expect(saves).toHaveLength(0)
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete the tape measures' }),
    )
    await expectFocus(() => screen.getByText('The tape measures were deleted.'))
    expect(saves).toEqual([{ method: 'DELETE', path: '/tape-measures/1', body: null }])
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/body/tape-measures/history/waist?range=months&done=deleted',
    )
  })

  it('has a way back when it does not exist', async () => {
    open('/body/tape-measures/99')
    await title('Tape measures not found')
    expect(link('Back to the tape measures')).toHaveAttribute('href', '/body/tape-measures')
  })
})

describe('the cards', () => {
  it('are the measures that some record has, with the two sides of a pair in one', async () => {
    stored = [
      record(1, 5, { leftArmCm: 32, neckCm: 38 }),
      record(2, 30, { waistCm: 85.5, leftArmCm: 31, rightArmCm: 32.5, rightCalfCm: 37 }),
    ]
    open('/body/tape-measures')
    await title('Tape measures')
    expect(cards()).toEqual([
      `Waist, 85.5\u00a0cm, ${day(30)}`,
      `Neck, 38.0\u00a0cm, ${day(5)}`,
      `Arms, Left: 32.0\u00a0cm, Right: –, ${day(5)}`,
      `Calves, Left: –, Right: 37.0\u00a0cm, ${day(30)}`,
    ])
    expect(link(`Last tape measures: ${day(5)}`)).toHaveAttribute('href', '/body/tape-measures/1')
    expect(screen.queryByRole('link', { name: '%' })).not.toBeInTheDocument()
  })

  it('stay with the tape turned off, with a way to turn it on', async () => {
    uses = false
    open('/body/tape-measures')
    await title('Tape measures')
    expect(cards()).toHaveLength(2)
    expect(link('Open the profile')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New tape measures' })).not.toBeInTheDocument()
  })
})

describe('the history of a measure', () => {
  it('joins the neighbors of a missing value, which the list shows as a dash', async () => {
    stored = [
      record(1, 5, { leftArmCm: 32, rightArmCm: 32.5 }),
      record(2, 20, { leftArmCm: 31.5 }),
      record(3, 40, { leftArmCm: 31, rightArmCm: 31.5 }),
    ]
    const { container } = open('/body/tape-measures?range=months')
    fireEvent.click(await screen.findByRole('link', { name: /^Arms, / }))
    await title('Arms')
    expect(rows()).toEqual([
      'DateLeft (cm)Right (cm)',
      `${day(5)}32.032.5`,
      `${day(20)}31.5–`,
      `${day(40)}31.031.5`,
    ])
    expect(container.querySelectorAll('figure path')).toHaveLength(2)
    expect(link('Back to the tape measures')).toHaveAttribute('href', '/body/tape-measures?range=months')
  })

  it('opens the page of the tape measures when there are none left', async () => {
    stored = []
    open('/body/tape-measures/history/arms')
    expect(await screen.findByRole('heading', { name: 'Add your first tape measures' })).toBeInTheDocument()
  })
})
