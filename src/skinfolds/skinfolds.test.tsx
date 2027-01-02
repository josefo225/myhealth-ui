import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, today, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import type { Sex } from '../profile/types.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import { answerRecords, problem } from '../test/records.ts'
import { answerSkinfolds } from '../test/skinfolds.ts'
import { answerWeights } from '../test/weights.ts'
import type { Session, SkinfoldMethod, SkinfoldResult } from './types.ts'

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days)
const day = (days: number) => formatDate(daysAgo(days))

const noFolds: Session['folds'] = {
  chestMm: null,
  axillaMm: null,
  tricepsMm: null,
  subscapularMm: null,
  abdomenMm: null,
  suprailiacMm: null,
  thighMm: null,
}

/** What the API says of an invented session. */
const result = (method: SkinfoldMethod, more: Partial<SkinfoldResult> = {}): SkinfoldResult => ({
  method,
  fatPercent: 17.2,
  leanPercent: 82.8,
  fatKilos: 13.8,
  leanKilos: 66.2,
  outsideStudyAge: false,
  outsideFormula: false,
  ...more,
})

const three = (more: Partial<SkinfoldResult> = {}) => result('JACKSON_POLLOCK_3', more)
const seven = (more: Partial<SkinfoldResult> = {}) => result('JACKSON_POLLOCK_7', more)

/** A man's session with the folds of the shorter method. */
const session = (id: number, days: number, more: Partial<Session> = {}): Session => ({
  id,
  date: daysAgo(days),
  folds: { ...noFolds, chestMm: 12.5, abdomenMm: 22, thighMm: 15 },
  results: [three()],
  weightKilos: 80,
  weightDate: daysAgo(days + 1),
  version: 3,
  ...more,
})

/** The backend. */
let stored: Session[]
let mine: SkinfoldMethod[]
let sex: Sex
let answerSave: () => Response
let saves: { method: string; path: string; body: Record<string, unknown> | null }[]

beforeEach(async () => {
  stored = [session(1, 5)]
  mine = ['JACKSON_POLLOCK_3']
  sex = 'MALE'
  saves = []
  answerSave = () => jsonResponse(200, stored[0])
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method !== 'GET') {
      const body = init?.body ? JSON.parse(String(init.body)) : null
      saves.push({ method: String(init?.method), path: url.pathname.replace('/api/v1', ''), body })
      return answerSave()
    }
    if (url.pathname.endsWith('/tape-measures')) {
      return answerRecords([], url, 'tapeMeasure.notFound')
    }
    if (url.pathname.includes('/skinfold')) {
      return answerSkinfolds(stored, url)
    }
    if (url.pathname.includes('/weights')) {
      return answerWeights([], url)
    }
    return jsonResponse(200, { machines: [], skinfoldMethods: mine, tapeMeasures: false, sex, version: 0 })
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
const link = (name: string | RegExp) => screen.getByRole('link', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const labels = () => screen.getAllByRole('textbox').map((input) => input.getAttribute('name'))
const rows = (name?: string) =>
  within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .map((row) => row.textContent)
const cards = () =>
  screen
    .getAllByRole('listitem')
    .flatMap((item) => within(item).queryAllByRole('link'))
    .map((card) => card.getAttribute('aria-label') ?? card.textContent)
    .filter((name) => name.startsWith('Jackson'))

describe('the tab of Body', () => {
  it('is not there without a method and without a history', async () => {
    mine = []
    stored = []
    open('/body')
    await title('Weight')
    expect(screen.queryByRole('navigation', { name: 'Body' })).not.toBeInTheDocument()
  })

  it.each([
    ['a method in the profile', ['JACKSON_POLLOCK_7'] as SkinfoldMethod[], []],
    ['only a history', [], [session(1, 5)]],
  ])('is there with %s', async (_, profile, sessions) => {
    mine = profile
    stored = sessions
    open('/body')
    fireEvent.click(await screen.findByRole('link', { name: 'Skinfolds' }))
    await title('Skinfolds')
    expect(link('Skinfolds')).toHaveAttribute('aria-current', 'page')
  })
})

describe('the form', () => {
  it('asks only for the folds of the method and the sex, and opens the result', async () => {
    stored = []
    const { router } = open('/body/skinfolds')
    await screen.findByRole('heading', { name: 'Add your first skinfolds' })
    expect(labels()).toEqual(['folds.chestMm', 'folds.abdomenMm', 'folds.thighMm'])
    expect(screen.getByText(/halfway between the front of the armpit/)).toBeInTheDocument()
    expect(box('Chest (mm)')).toBeRequired()

    type(box('Chest (mm)'), '12,5')
    type(box('Abdomen (mm)'), '22')
    type(box('Thigh (mm)'), '15')
    answerSave = () => {
      stored = [session(7, 0)]
      return jsonResponse(201, stored[0])
    }
    fireEvent.click(button('Save'))

    await expectFocus(() => screen.getByText('The skinfolds were saved.'))
    expect(router.state.location.pathname).toBe('/body/skinfolds/7')
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/skinfolds',
        body: { date: today(), folds: { chestMm: 12.5, abdomenMm: 22, thighMm: 15 } },
      },
    ])
  })

  it('asks a woman for hers, and says where her chest fold is', async () => {
    sex = 'FEMALE'
    const { router } = open('/body/skinfolds/new')
    await title('New skinfolds')
    expect(labels()).toEqual(['folds.tricepsMm', 'folds.suprailiacMm', 'folds.thighMm'])

    mine = ['JACKSON_POLLOCK_7']
    await router.navigate('/body/skinfolds')
    await router.navigate('/body/skinfolds/new')
    expect(await screen.findByText(/one third of the way from the armpit/)).toBeInTheDocument()
  })

  it('with two methods, only the folds of both are required', async () => {
    mine = ['JACKSON_POLLOCK_7', 'JACKSON_POLLOCK_3']
    open('/body/skinfolds/new')
    await title('New skinfolds')
    expect(labels()).toHaveLength(7)
    expect(box('Thigh (mm)')).toBeRequired()
    expect(box('Triceps (mm)')).not.toBeRequired()
    expect(box('Triceps (mm)')).toHaveAccessibleDescription(
      /You can leave it empty: it is only for Jackson-Pollock, 7\u00a0folds\.$/,
    )
    expect(box('Thigh (mm)')).not.toHaveAccessibleDescription(/leave it empty/)
  })

  it('keeps every saved fold, also of a method that is turned off', async () => {
    const folds = { ...noFolds, chestMm: 12.5, abdomenMm: 22, thighMm: 15, tricepsMm: 9 }
    stored = [session(1, 5, { folds })]
    mine = []
    open('/body/skinfolds/1/edit')
    await title('Edit the skinfolds')
    expect(box('Triceps (mm)')).toHaveValue('9')
    expect(box('Triceps (mm)')).toHaveAccessibleDescription(/your methods don’t use it now\.$/)

    type(box('Chest (mm)'), '13')
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves).toHaveLength(1))
    expect(saves[0]).toEqual({
      method: 'PUT',
      path: '/skinfolds/1',
      body: {
        date: daysAgo(5),
        folds: { chestMm: 13, abdomenMm: 22, thighMm: 15, tricepsMm: 9 },
        version: 3,
      },
    })
  })

  it('without methods, leads to the profile', async () => {
    mine = []
    stored = []
    open('/body/skinfolds')
    expect(await screen.findByRole('link', { name: 'Choose the methods' })).toHaveAttribute(
      'href',
      '/more/profile',
    )
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows an error of the API next to its fold, and the missing folds in the form', async () => {
    open('/body/skinfolds/new')
    await title('New skinfolds')
    for (const name of ['Chest (mm)', 'Abdomen (mm)', 'Thigh (mm)']) {
      type(box(name), '200')
    }
    const args = { value: '100', inclusive: true }
    answerSave = () =>
      problem(400, 'request.validation', {
        errors: { 'folds.thighMm': { code: 'DecimalMax', message: 'x', args } },
      })
    fireEvent.click(button('Save'))
    await expectFocus(() => box('Thigh (mm)'))
    expect(screen.getByText('Must be 100 or less.')).toBeInTheDocument()

    answerSave = () => problem(422, 'skinfold.foldsMissing')
    fireEvent.click(button('Save'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/folds/))
    expect(box('Chest (mm)')).toHaveValue('200')
  })

  it('opens a day that already has a session with what was typed', async () => {
    stored = [session(1, 0, { folds: { ...noFolds, tricepsMm: 9, thighMm: 15 } })]
    const { router } = open('/body/skinfolds/new')
    await title('New skinfolds')
    type(box('Chest (mm)'), '14')
    type(box('Abdomen (mm)'), '21')
    type(box('Thigh (mm)'), '16')
    answerSave = () => problem(422, 'skinfold.dateTaken', { args: { date: today() } })
    fireEvent.click(button('Save'))

    fireEvent.click(await screen.findByRole('link', { name: 'Open that day with what you typed' }))
    await title('Edit the skinfolds')
    expect(router.state.location.pathname).toBe(`/body/skinfolds/on/${today()}`)
    expect(box('Chest (mm)')).toHaveValue('14')
    expect(box('Thigh (mm)')).toHaveValue('16')
    // Not asked in the other form: what the day has stays.
    expect(box('Triceps (mm)')).toHaveValue('9')
    expect(screen.getByText(/nothing is saved yet/)).toBeInTheDocument()
  })

  it('keeps what was typed after a conflict and when the server fails', async () => {
    open('/body/skinfolds/1/edit')
    await title('Edit the skinfolds')
    type(box('Chest (mm)'), '14')
    answerSave = () => {
      stored = [session(1, 5, { version: 4 })]
      return problem(409, 'conflict.version')
    }
    fireEvent.click(button('Save'))
    expect(await screen.findByText(/What you typed is still here/)).toBeInTheDocument()
    expect(box('Chest (mm)')).toHaveValue('14')

    answerSave = () => problem(500, 'server.error')
    fireEvent.click(button('Save'))
    await waitFor(() => expect(saves).toHaveLength(2))
    expect(saves[1].body).toMatchObject({ version: 4 })
    expect(await screen.findByText(/req-1/)).toBeInTheDocument()
    expect(box('Chest (mm)')).toHaveValue('14')
  })
})

describe('a session', () => {
  it('shows what each method says, the weight that was used and the folds', async () => {
    open('/body/skinfolds/1')
    await title(`Skinfolds of ${day(5)}`)
    expect(rows('Jackson-Pollock, 3\u00a0folds').slice(1)).toEqual([
      'Fat13.8\u00a0kg17.2',
      'Fat-free mass66.2\u00a0kg82.8',
    ])
    expect(screen.getByText(`The kilos are calculated with your weight of 80 kg on ${day(6)}.`)).toBeVisible()
    expect(rows('The folds')).toEqual(['Foldmm', 'Chest12.5', 'Abdomen22.0', 'Thigh15.0'])
    expect(screen.queryByText(/less reliable/)).not.toBeInTheDocument()
  })

  it('says why a method has no result, and when to trust it less', async () => {
    mine = ['JACKSON_POLLOCK_3', 'JACKSON_POLLOCK_7']
    stored = [session(1, 5, { results: [three({ outsideStudyAge: true })] })]
    open('/body/skinfolds/1')
    await title(`Skinfolds of ${day(5)}`)
    expect(screen.getByText(/This result is less reliable/)).toBeInTheDocument()
    expect(screen.getByText(/some folds of this method are missing/)).toBeInTheDocument()
  })

  it('says when the folds are outside the formula, without a table', async () => {
    const none = { fatPercent: null, leanPercent: null, fatKilos: null, leanKilos: null }
    stored = [session(1, 5, { results: [three({ ...none, outsideFormula: true })] })]
    open('/body/skinfolds/1')
    await title(`Skinfolds of ${day(5)}`)
    expect(screen.getByText(/too thick or too thin/)).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Jackson-Pollock, 3\u00a0folds' })).not.toBeInTheDocument()
    expect(screen.queryByText(/The kilos are calculated/)).not.toBeInTheDocument()
  })

  it('has no kilos without a weight, never 0', async () => {
    const results = [three({ fatKilos: null, leanKilos: null })]
    stored = [session(1, 5, { results, weightKilos: null, weightDate: null })]
    open('/body/skinfolds/1')
    await title(`Skinfolds of ${day(5)}`)
    expect(rows('Jackson-Pollock, 3\u00a0folds').slice(1)).toEqual(['Fat–17.2', 'Fat-free mass–82.8'])
    expect(screen.getByText(/There are no kilos/)).toBeInTheDocument()
  })

  it('is deleted after asking, and goes back to the history it was opened from', async () => {
    stored = [session(1, 5), session(2, 9)]
    const { router } = open('/body/skinfolds/history/JACKSON_POLLOCK_3?unit=amount')
    fireEvent.click(await screen.findByRole('link', { name: day(5) }))
    await title(`Skinfolds of ${day(5)}`)
    answerSave = () => {
      stored = [stored[1]]
      return new Response(null, { status: 204 })
    }
    fireEvent.click(button('Delete the skinfolds'))
    expect(saves).toHaveLength(0)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete the skinfolds' }))

    await expectFocus(() => screen.getByText('The skinfolds were deleted.'))
    expect(saves).toEqual([{ method: 'DELETE', path: '/skinfolds/1', body: null }])
    expect(router.state.location.pathname).toBe('/body/skinfolds/history/JACKSON_POLLOCK_3')
    expect(router.state.location.search).toBe('?unit=amount&done=deleted')
  })

  it('has a way back when it does not exist', async () => {
    open('/body/skinfolds/99')
    await title('Skinfolds not found')
    expect(link('Back to the skinfolds')).toHaveAttribute('href', '/body/skinfolds')
  })
})

describe('the cards', () => {
  it('are one for each method, also one that is turned off, never joined', async () => {
    stored = [
      session(1, 5),
      session(2, 30, { results: [three({ fatPercent: 18 }), seven({ fatPercent: 19, fatKilos: 15.24 })] }),
    ]
    open('/body/skinfolds')
    await title('Skinfolds')
    expect(cards()).toEqual([
      expect.stringContaining('Jackson-Pollock, 3\u00a0folds, 17.2\u00a0%'),
      expect.stringContaining('Jackson-Pollock, 7\u00a0folds, 19.0\u00a0%'),
    ])
    fireEvent.click(link('kg'))
    await waitFor(() => expect(cards()[1]).toContain('15.2\u00a0kg'))
    expect(link(`Last skinfolds: ${day(5)}`)).toHaveAttribute('href', '/body/skinfolds/1')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('show a dash, not 0, for kilos that no session has', async () => {
    stored = [session(1, 5, { results: [three({ fatKilos: null, leanKilos: null })] })]
    open('/body/skinfolds?unit=amount')
    await title('Skinfolds')
    expect(cards()).toEqual([expect.stringContaining('3\u00a0folds, –')])
  })

  it('stay with every method turned off, with a way to choose one', async () => {
    mine = []
    open('/body/skinfolds')
    await title('Skinfolds')
    expect(cards()).toHaveLength(1)
    expect(link('Choose the methods')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New skinfolds' })).not.toBeInTheDocument()
  })

  it('say when no session has a result', async () => {
    stored = [session(1, 5, { results: [] })]
    open('/body/skinfolds')
    expect(await screen.findByText(/No method has all its folds/)).toBeInTheDocument()
  })
})

describe('the history of a method', () => {
  it('joins the neighbors of a session without its value, which the list shows as a dash', async () => {
    stored = [
      session(1, 5, { results: [three(), seven({ fatPercent: 16 })] }),
      session(2, 20),
      session(3, 40, { results: [seven({ fatPercent: 18 })] }),
    ]
    const { container } = open('/body/skinfolds?range=months')
    fireEvent.click(await screen.findByRole('link', { name: /^Jackson-Pollock, 7\u00a0folds/ }))
    await title('Jackson-Pollock, 7\u00a0folds')

    expect(rows()).toEqual(['DateFat (%)', `${day(5)}16.0`, `${day(20)}–`, `${day(40)}18.0`])
    expect(container.querySelector('figcaption')).toHaveTextContent(/^2 values, /)
    expect(container.querySelectorAll('figure path')).toHaveLength(1)
    expect(link('Back to the skinfolds')).toHaveAttribute('href', '/body/skinfolds?range=months')
  })

  it('opens the page of the skinfolds when there are none left', async () => {
    stored = []
    open('/body/skinfolds/history/JACKSON_POLLOCK_3')
    expect(await screen.findByRole('heading', { name: 'Add your first skinfolds' })).toBeInTheDocument()
  })
})
