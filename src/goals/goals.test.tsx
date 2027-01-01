import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, today, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { fakeUser, logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import type { CurrentGoal, Goal, Suggestion } from './types.ts'

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days)

const losing: Goal = { id: 2, type: 'LOSE', gramsPerWeek: 300, targetKcal: 1700, startDate: daysAgo(30) }
const gaining: Goal = { id: 1, type: 'GAIN', gramsPerWeek: 200, targetKcal: 2300, startDate: daysAgo(90) }

const suggested: Suggestion = {
  type: 'LOSE',
  gramsPerWeek: 250,
  burnedKcal: 2000,
  targetKcal: 1730,
  minTargetKcal: 1200,
  limited: false,
  expectedGramsPerWeek: -250,
  kilos: 80.5,
  weightDate: '2026-12-20',
}

const problem = (status: number, code: string, more: object = {}) =>
  jsonResponse(status, { code, requestId: 'req-1', ...more })

/** The backend: newest goal first. */
let goals: Goal[]
let current: Partial<CurrentGoal>
let hasProfile: boolean
let weights: number
let answerSuggestion: (query: URLSearchParams) => Response | Promise<Response>
let answerSave: () => Response
let asked: string[]
let saves: unknown[]

function answerGet(url: URL): Response | Promise<Response> {
  const path = url.pathname.replace('/api/v1', '')
  if (path === '/profile') {
    return hasProfile ? jsonResponse(200, { version: 0 }) : problem(404, 'profile.notFound')
  }
  if (path === '/goals/current') {
    return goals.length > 0
      ? jsonResponse(200, { ...goals[0], minTargetKcal: 1200, belowLimit: false, ...current })
      : problem(404, 'goal.notFound')
  }
  if (path === '/goals/suggestion') {
    asked.push(url.searchParams.toString())
    return answerSuggestion(url.searchParams)
  }
  if (path === '/goals') {
    const number = Number(url.searchParams.get('page') ?? 0)
    const page = { size: 20, number, totalElements: goals.length, totalPages: Math.ceil(goals.length / 20) }
    return jsonResponse(200, { content: goals.slice(number * 20, (number + 1) * 20), page })
  }
  return jsonResponse(200, {
    content: [],
    page: { size: 1, number: 0, totalElements: weights, totalPages: 1 },
  })
}

beforeEach(async () => {
  goals = []
  current = {}
  hasProfile = true
  weights = 1
  asked = []
  saves = []
  answerSuggestion = () => jsonResponse(200, suggested)
  answerSave = () => {
    goals = [losing]
    return jsonResponse(201, losing)
  }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (init?.method === 'GET') {
      return answerGet(new URL(String(input)))
    }
    saves.push(JSON.parse(String(init?.body)))
    return answerSave()
  })
  await logInAs()
})

async function open(path = '/more/goal') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'Goal' })
  return router
}

const option = (name: string) => screen.getByRole('radio', { name })
const speed = () => screen.getByRole('textbox', { name: 'Speed (grams per week)' })
const calories = () => screen.getByRole('textbox', { name: 'Calories per day' })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const suggest = () => fireEvent.click(button('Suggest the calories'))

describe('a user without a goal', () => {
  it('accepts the suggestion and sees the goal', async () => {
    await open()
    expect(screen.getByText('The numbers on this page are estimates, not medical advice.')).toBeVisible()
    expect(speed()).toHaveValue('250')
    expect(calories()).toHaveValue('')
    expect(button('Save')).toBeDisabled()

    fireEvent.click(option('Lose weight'))
    suggest()
    expect(await screen.findByText('Suggestion: 1730 kcal per day')).toBeInTheDocument()
    expect(asked).toEqual(['type=LOSE&gramsPerWeek=250'])
    expect(screen.getByText(/expect to lose about 250 g per week/)).toBeInTheDocument()
    expect(screen.getByText(/your weight of 80\.5 kg on 20\/12\/26/)).toBeInTheDocument()
    expect(calories()).toHaveValue('')

    fireEvent.click(button(/^Use 1730\skcal$/))
    expect(calories()).toHaveValue('1730')
    fireEvent.click(button('Save'))

    await expectFocus(() => screen.getByText('Your goal was saved. It starts today.'))
    expect(saves).toEqual([{ type: 'LOSE', gramsPerWeek: 250, targetKcal: 1730, startDate: today() }])
    expect(screen.getByRole('heading', { name: 'Current goal' })).toBeInTheDocument()
    expect(button('Save')).toBeDisabled()
  })

  it('maintains the weight without a speed', async () => {
    await open()
    fireEvent.click(option('Maintain weight'))
    expect(screen.queryByRole('textbox', { name: /Speed/ })).not.toBeInTheDocument()
    answerSuggestion = () =>
      jsonResponse(200, { ...suggested, type: 'MAINTAIN', gramsPerWeek: null, expectedGramsPerWeek: 0 })
    suggest()
    expect(await screen.findByText(/expect to keep your weight/)).toBeInTheDocument()
    expect(asked).toEqual(['type=MAINTAIN'])

    type(calories(), '2000')
    fireEvent.click(button('Save'))

    await screen.findByText(/Your goal was saved/)
    expect(saves).toEqual([{ type: 'MAINTAIN', gramsPerWeek: null, targetKcal: 2000, startDate: today() }])
  })

  it('sends the day of today, also when the page opened yesterday', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T23:59:50') })
    try {
      await logInAs(fakeUser())
      await open()
      fireEvent.click(option('Lose weight'))
      type(calories(), '1800')
      vi.setSystemTime(new Date('2027-01-01T00:00:10'))
      fireEvent.click(button('Save'))
      await screen.findByText(/Your goal was saved/)
    } finally {
      vi.useRealTimers()
    }
    expect(saves).toMatchObject([{ startDate: '2027-01-01' }])
  })

  it.each([
    ['a profile', () => (hasProfile = false), 'Create the profile', '/more/profile'],
    ['a weight', () => (weights = 0), 'Add a weight', '/body/weights/new'],
  ])('without %s, gets the way to add it instead of the form', async (_, remove, label, path) => {
    remove()
    await open()

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', path)
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
  })

  it('comes from the first weight with its message', async () => {
    await open('/more/goal?done=weight')

    const message = screen.getByText(/^The weight was saved\. Now choose your goal\./)
    await expectFocus(() => message)
    expect(message).toBeVisible()
  })
})

describe('the suggestion', () => {
  it('is never left for another type or speed, and neither are the calories', async () => {
    await open()
    fireEvent.click(option('Lose weight'))
    suggest()
    fireEvent.click(await screen.findByRole('button', { name: /^Use 1730\skcal$/ }))

    type(speed(), '500')
    expect(screen.queryByText(/^Suggestion/)).not.toBeInTheDocument()
    expect(calories()).toHaveValue('')
    expect(calories()).toBeInvalid()

    type(calories(), '1500')
    fireEvent.click(option('Gain weight'))
    expect(calories()).toHaveValue('')
  })

  it('ignores an answer that arrives after a change', async () => {
    const answers: ((response: Response) => void)[] = []
    answerSuggestion = () => new Promise<Response>((resolve) => answers.push(resolve))
    await open()
    fireEvent.click(option('Lose weight'))
    suggest()
    await screen.findByRole('button', { name: 'Calculating…' })
    type(speed(), '500')
    await act(async () => answers[0](jsonResponse(200, suggested)))

    await screen.findByRole('button', { name: 'Suggest the calories' })
    expect(screen.queryByText(/^Suggestion/)).not.toBeInTheDocument()
  })

  it('shows the last one asked for, whatever arrives first', async () => {
    const answers: ((response: Response) => void)[] = []
    answerSuggestion = () => new Promise<Response>((resolve) => answers.push(resolve))
    await open()
    fireEvent.click(option('Lose weight'))
    suggest()
    await vi.waitFor(() => expect(answers).toHaveLength(1))
    type(speed(), '500')
    fireEvent.click(button('Calculating…'))
    await vi.waitFor(() => expect(answers).toHaveLength(2))

    await act(async () =>
      answers[1](jsonResponse(200, { ...suggested, gramsPerWeek: 500, targetKcal: 1450 })),
    )
    await act(async () => answers[0](jsonResponse(200, suggested)))

    expect(await screen.findByText('Suggestion: 1450 kcal per day')).toBeInTheDocument()
  })

  it.each([
    [
      'a slower loss',
      { gramsPerWeek: 500, targetKcal: 1200, expectedGramsPerWeek: -450 },
      /lowest calories allowed for you\. So the speed is not the 500 g per week/,
      /expect to lose about 450 g per week/,
    ],
    [
      'no loss',
      { targetKcal: 1200, expectedGramsPerWeek: 30 },
      /lowest calories allowed/,
      'With these calories, no weight loss is expected.',
    ],
    [
      'the highest calories',
      { type: 'GAIN', targetKcal: 6000, expectedGramsPerWeek: 100 },
      /highest calories allowed/,
      /expect to gain about 100 g per week/,
    ],
  ])('explains a limit: %s', async (_, limits, limit, expected) => {
    const answer = { ...suggested, ...limits, limited: true }
    answerSuggestion = () => jsonResponse(200, answer)
    await open()
    fireEvent.click(option(answer.type === 'GAIN' ? 'Gain weight' : 'Lose weight'))
    type(speed(), String(answer.gramsPerWeek))
    suggest()

    expect(await screen.findByText(limit)).toBeInTheDocument()
    expect(screen.getByText(expected)).toBeInTheDocument()
  })

  it('asks for the type first', async () => {
    await open()
    suggest()

    expect(asked).toEqual([])
  })

  it.each(['', '49', '901', '250.5', 'fast'])('is not asked for with the speed "%s"', async (value) => {
    await open()
    fireEvent.click(option('Lose weight'))
    type(speed(), value)
    suggest()

    expect(speed()).toBeInvalid()
    expect(asked).toEqual([])
  })

  it.each(['50', '99', '100', '899', '900'])('is asked for with the speed "%s"', async (value) => {
    await open()
    fireEvent.click(option('Lose weight'))
    type(speed(), value)
    suggest()

    await vi.waitFor(() => expect(asked).toEqual([`type=LOSE&gramsPerWeek=${value}`]))
  })

  it('can be asked for again after a server that failed', async () => {
    await open()
    fireEvent.click(option('Lose weight'))
    answerSuggestion = () => problem(500, 'server.error')
    suggest()
    expect(await screen.findByRole('alert')).toHaveTextContent('unexpected error')

    answerSuggestion = () => jsonResponse(200, suggested)
    suggest()
    expect(await screen.findByText(/^Suggestion/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers to add a weight that was deleted meanwhile', async () => {
    await open()
    fireEvent.click(option('Lose weight'))
    answerSuggestion = () => problem(422, 'goal.weightMissing')
    suggest()

    expect(await screen.findByRole('link', { name: 'Add a weight' })).toBeInTheDocument()
  })
})

describe('a user with goals', () => {
  beforeEach(() => {
    goals = [losing, gaining]
  })

  it('sees the current one and the past ones, and the form starts as the current one', async () => {
    await open()

    const past = screen.getByRole('table', { name: 'Past goals' })
    expect(within(past).getAllByRole('row')).toHaveLength(2)
    expect(within(past).getByRole('cell', { name: /^Gain weight, 200\sg per week$/ })).toBeInTheDocument()
    expect(screen.getByText('Lose weight, 300 g per week')).toBeInTheDocument()
    expect(screen.getByText(formatDate(losing.startDate))).toBeInTheDocument()
    expect(screen.getByText(/The new goal starts today/)).toBeInTheDocument()
    expect(option('Lose weight')).toBeChecked()
    expect(calories()).toHaveValue('1700')
    expect(button('Save')).toBeDisabled()
  })

  it('gets the saved calories back with their type and speed', async () => {
    await open()
    fireEvent.click(option('Gain weight'))
    expect(calories()).toHaveValue('')

    fireEvent.click(option('Lose weight'))
    expect(calories()).toHaveValue('1700')
    expect(button('Save')).toBeDisabled()
  })

  it('reads that a goal from today will be replaced', async () => {
    goals = [{ ...losing, startDate: today() }]
    await open()

    expect(screen.getByText(/If you save another one today, it replaces it/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('is asked for a new one when the target is below the limit', async () => {
    current = { belowLimit: true, minTargetKcal: 1500 }
    await open()

    expect(screen.getByText(/below the lowest calories allowed for you \(1500 kcal\)/)).toBeInTheDocument()
  })

  it('sees the lowest target next to the calories, with what was typed', async () => {
    await open()
    type(calories(), '900')
    answerSave = () => problem(422, 'goal.targetTooLow', { args: { min: 1200 } })
    fireEvent.click(button('Save'))

    await expectFocus(() => calories())
    expect(calories()).toHaveAccessibleDescription(/Type 1200\skcal or more\./)
    expect(calories()).toHaveValue('900')
  })

  it('never mixes what was typed with a goal saved in another tab', async () => {
    await open()
    type(calories(), '900')
    answerSave = () => {
      goals = [{ ...gaining, id: 3, targetKcal: 2500, startDate: today() }, ...goals]
      return problem(422, 'goal.targetTooLow', { args: { min: 1200 } })
    }
    fireEvent.click(button('Save'))

    await screen.findByText(/started today/)
    expect(option('Lose weight')).toBeChecked()
    expect(speed()).toHaveValue('300')
    expect(calories()).toHaveValue('900')
  })

  it.each([
    ['goal.startDateNotToday', { startDate: '2026-12-01' }, /must start today, not on 01\/12\/26/],
    ['goal.beforeCurrent', { currentStartDate: '2027-02-01' }, /starts on 01\/02\/27/],
    ['server.error', {}, /unexpected error/],
  ])('keeps the form with %s', async (code, args, text) => {
    await open()
    type(calories(), '1800')
    answerSave = () => problem(code === 'server.error' ? 500 : 422, code, { args })
    fireEvent.click(button('Save'))

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(calories()).toHaveValue('1800')
    await expectFocus(() => button('Save'))
  })
})
