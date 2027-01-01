import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, monthsBefore, today, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import type { Weight } from './types.ts'

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days)

const composition = {
  machine: 'INBODY',
  fatKilos: 16.1,
  fatPercent: null,
  percents: { fat: 20.1, fatFree: 79.9 },
  addsUp: true,
}

function weight(id: number, date: string, kilos: number, more: Partial<Weight> = {}): Weight {
  return { id, date, kilos, bmi: 26.1, composition: null, version: 0, ...more }
}

/** The backend: its weights, and its answer to the next request that changes something. */
let stored: Weight[]
let hasGoal: boolean
let answerSave: () => Response
const requests: { method: string; path: string; body?: unknown }[] = []

const saves = () => requests.filter(({ method }) => method !== 'GET')

const problem = (status: number, code: string, more: object = {}) =>
  jsonResponse(status, { code, requestId: 'req-1', ...more })

function answerGet(url: URL): Response {
  if (url.pathname.endsWith('/profile')) {
    return jsonResponse(200, { version: 0 })
  }
  if (url.pathname.includes('/goals')) {
    return hasGoal ? jsonResponse(200, {}) : problem(404, 'goal.notFound')
  }
  const id = /\/weights\/(.+)$/.exec(url.pathname)?.[1]
  if (id) {
    const found = stored.find((one) => String(one.id) === id)
    return found ? jsonResponse(200, found) : problem(404, 'weight.notFound')
  }
  const [from, to] = [url.searchParams.get('from') ?? '', url.searchParams.get('to') ?? '9999-12-31']
  const [size, number] = [
    Number(url.searchParams.get('size') ?? 20),
    Number(url.searchParams.get('page') ?? 0),
  ]
  const all = stored
    .filter(({ date }) => date >= from && date <= to)
    .toSorted((a, b) => b.date.localeCompare(a.date))
  return jsonResponse(200, {
    content: all.slice(number * size, (number + 1) * size),
    page: { size, number, totalElements: all.length, totalPages: Math.ceil(all.length / size) },
  })
}

beforeEach(async () => {
  stored = [weight(1, daysAgo(0), 80.5), weight(2, daysAgo(10), 82), weight(3, daysAgo(200), 85)]
  hasGoal = true
  requests.length = 0
  answerSave = () => jsonResponse(200, stored[0])
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    const method = String(init?.method)
    const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
    requests.push({ method, path: url.pathname.replace('/api/v1', '') + url.search, body })
    return method === 'GET' ? answerGet(url) : answerSave()
  })
  await logInAs()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name })
const kilos = () => screen.findByRole('textbox', { name: 'Weight (kg)' })
const date = () => screen.getByLabelText('Date')
const button = (name: string) => screen.getByRole('button', { name })
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const rows = () => screen.getAllByRole('row').map((row) => row.textContent)

describe('the list', () => {
  it('shows every weight, newest first, with the BMI only as a number', async () => {
    stored[1].bmi = null
    open('/body')

    await title('Weight')
    expect(rows()).toEqual([
      'DatekgBMI',
      `${formatDate(daysAgo(0))}80.5026.1`,
      `${formatDate(daysAgo(10))}82.00–`,
      `${formatDate(daysAgo(200))}85.0026.1`,
    ])
  })

  it('has pages, which keep the range, and the way back from a weight', async () => {
    stored = Array.from({ length: 45 }, (_, index) => weight(index + 1, daysAgo(index), 80))
    const router = open('/body?range=year')
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: formatDate(daysAgo(20)) }))
    await title('Edit the weight')
    fireEvent.click(screen.getByRole('link', { name: 'Back to the weights' }))

    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?range=year&page=1')
  })

  it('opens the last page when the one of the address does not exist any more', async () => {
    const router = open('/body?page=3&done=deleted')

    await expectFocus(() => screen.getByText('The weight was deleted.'))
    expect(router.state.location.search).toBe('?done=deleted')
  })

  it('says when there is nothing yet', async () => {
    stored = []
    open('/body')

    expect(await screen.findByText(/You don’t have any weights yet/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

describe('the chart', () => {
  it('shows 3 months, or a year from the address, and describes it in text', async () => {
    const router = open('/body')
    expect(await screen.findByText(/^2 weights, from 82 kg on .+ to 80\.5 kg on /)).toBeInTheDocument()
    expect(requests.map(({ path }) => path)).toContain(
      `/weights?from=${monthsBefore(today(), 3)}&page=0&size=100`,
    )
    expect(screen.getByRole('link', { name: '3 months' })).toHaveAttribute('aria-current', 'true')

    fireEvent.click(screen.getByRole('link', { name: '1 year' }))

    expect(await screen.findByText(/^3 weights, from 85 kg on /)).toBeInTheDocument()
    expect(router.state.location.search).toBe('?range=year')
    expect(screen.getByRole('link', { name: '1 year' })).toHaveAttribute('aria-current', 'true')
  })

  it('loads a whole year of daily weights', async () => {
    stored = Array.from({ length: 400 }, (_, index) => weight(index + 1, daysAgo(index), 80 + (index % 3)))
    const { container } = render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/body?range=year'] })} />,
    )

    const days = toDayNumber(today()) - toDayNumber(monthsBefore(today(), 12)) + 1
    expect(await screen.findByText(new RegExp(`^${days} weights`))).toBeInTheDocument()
    // The line has every day; so many circles would hide it.
    expect(container.querySelectorAll('figure circle')).toHaveLength(1)
  })

  it('puts the weights at their real distance in time', async () => {
    stored = [
      weight(1, today(), 80),
      weight(2, monthsBefore(today(), 3), 82),
      weight(3, fromDayNumber(toDayNumber(monthsBefore(today(), 3)) + 1), 81),
    ]
    const { container } = render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/body'] })} />,
    )
    await screen.findByText(/^3 weights/)

    const positions = Array.from(container.querySelectorAll('figure circle'), (circle) =>
      parseFloat(circle.getAttribute('cx') ?? ''),
    )
    expect(positions[0]).toBe(0)
    expect(positions[1]).toBeLessThan(1.2)
    expect(positions[2]).toBe(100)
  })

  it('describes one weight', async () => {
    stored = [weight(1, today(), 80.5)]
    open('/body')

    expect(await screen.findByText(`One weight: 80.5 kg on ${formatDate(today())}.`)).toBeInTheDocument()
  })

  it('says when the range has no weights, and keeps the list', async () => {
    stored = [weight(3, daysAgo(200), 85)]
    open('/body')

    expect(await screen.findByText('There are no weights in this time.')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })
})

describe('a new weight', () => {
  it('starts with today, accepts a comma and goes back to the list', async () => {
    const router = open('/body?range=year')
    fireEvent.click(await screen.findByRole('link', { name: 'New weight' }))
    await title('New weight')
    expect(date()).toHaveValue(today())
    expect(date()).toHaveAttribute('max', today())
    expect(button('Save')).toBeDisabled()

    type(await kilos(), '80,5')
    fireEvent.click(button('Save'))

    await expectFocus(() => screen.getByText('The weight was saved.'))
    expect(saves()).toEqual([{ method: 'POST', path: '/weights', body: { date: today(), kilos: 80.5 } }])
    expect(router.state.location.search).toBe('?range=year&done=saved')
  })

  it.each([
    ['opens the goal after the first one', 0, false, '/more/goal?done=weight'],
    ['goes to the list when the user already has a goal', 0, true, '/body?done=saved'],
    ['goes to the list after the other ones', 1, false, '/body?done=saved'],
  ])('%s', async (_, before, goal, expected) => {
    stored = stored.slice(0, before)
    hasGoal = goal
    const router = open('/body/weights/new')
    type(await kilos(), '80')
    answerSave = () => {
      stored = [...stored, weight(9, daysAgo(1), 80)]
      return jsonResponse(201, stored[0])
    }
    fireEvent.click(button('Save'))

    await waitFor(() => {
      const { pathname, search } = router.state.location
      expect(pathname + search).toBe(expected)
    })
  })

  it('offers to edit the weight of a day that has one', async () => {
    const router = open('/body/weights/new')
    type(await kilos(), '80')
    answerSave = () => problem(422, 'weight.dateTaken', { args: { date: daysAgo(10) } })
    fireEvent.click(button('Save'))

    const link = await screen.findByRole('link', { name: 'Edit the weight of that day' })
    await expectFocus(() => date())
    expect(date()).toHaveAccessibleDescription(
      `You already have a weight on ${formatDate(daysAgo(10))}. Edit that one, or choose another day.`,
    )
    expect(await kilos()).toHaveValue('80')

    fireEvent.click(link)
    fireEvent.click(await screen.findByRole('button', { name: 'Leave without saving' }))
    await title('Edit the weight')
    expect(await kilos()).toHaveValue('82')
    expect(router.state.location.pathname).toBe('/body/weights/2')
  })

  it.each([
    ['weight.futureDate', { date: '2027-01-02' }, 'The date 02/01/27 is in the future.'],
    ['weight.dateTooOld', { date: '0206-01-02', min: '1900-01-01' }, 'The date is too old. Check the year.'],
  ])('shows %s next to the date', async (code, args, text) => {
    open('/body/weights/new')
    type(await kilos(), '80')
    answerSave = () => problem(422, code, { args })
    fireEvent.click(button('Save'))

    await screen.findByRole('alert')
    expect(date()).toHaveAccessibleDescription(expect.stringContaining(text))
    await expectFocus(() => date())
  })

  it('keeps the form when the server fails', async () => {
    open('/body/weights/new')
    type(await kilos(), '80')
    answerSave = () => problem(500, 'server.error')
    fireEvent.click(button('Save'))

    expect(await screen.findByRole('alert')).toHaveTextContent('unexpected error')
    expect(await kilos()).toHaveValue('80')
    await expectFocus(() => button('Save'))
  })
})

describe('editing a weight', () => {
  beforeEach(() => {
    stored[0] = weight(1, daysAgo(0), 80.5, { composition, version: 4 })
  })

  it("sends the machine's values back exactly as they came", async () => {
    open('/body/weights/1')
    expect(await screen.findByText(/This weight has values from a machine/)).toBeInTheDocument()
    expect(button('Save')).toBeDisabled()

    type(await kilos(), '80.2')
    fireEvent.click(button('Save'))

    expect(await screen.findByText('The weight was saved.')).toBeInTheDocument()
    expect(saves()).toEqual([
      { method: 'PUT', path: '/weights/1', body: { date: today(), kilos: 80.2, composition, version: 4 } },
    ])
  })

  it("explains kilos below one of the machine's values, and keeps them", async () => {
    open('/body/weights/1')
    type(await kilos(), '40')
    answerSave = () => problem(422, 'weight.partTooHeavy', { args: { field: 'fatFreeKilos', max: 40 } })
    fireEvent.click(button('Save'))

    await screen.findByRole('alert')
    expect(await kilos()).toHaveAccessibleDescription(
      /One of the machine’s values is more than .+ \(40\skg\)/,
    )
    expect(await kilos()).toHaveValue('40')
    await expectFocus(() => kilos())
  })

  it('explains other errors of values that the form does not show', async () => {
    open('/body/weights/1')
    type(await kilos(), '90')
    const fatPercent = { code: 'DecimalMax', message: 'English', args: { value: '75' } }
    answerSave = () =>
      problem(400, 'request.validation', { errors: { 'composition.fatPercent': fatPercent } })
    fireEvent.click(button('Save'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not accept the machine’s values',
    )
    expect(await kilos()).toHaveValue('90')
  })

  it('keeps what was typed after a conflict, and saves with the new version', async () => {
    open('/body/weights/1')
    type(await kilos(), '79')
    answerSave = () => {
      stored[0] = weight(1, daysAgo(1), 81, { version: 5 })
      return problem(409, 'conflict.version')
    }
    fireEvent.click(button('Save'))

    expect(await screen.findByRole('alert')).toHaveTextContent('What you typed is still here')
    expect(date()).toHaveValue(daysAgo(1))

    answerSave = () => jsonResponse(200, stored[0])
    fireEvent.click(button('Save'))
    const body = { date: daysAgo(1), kilos: 79, composition: null, version: 5 }
    await waitFor(() => expect(saves().at(-1)?.body).toEqual(body))
  })

  it('can edit a weight from tomorrow, saved before a trip', async () => {
    stored[0].date = daysAgo(-1)
    open('/body/weights/1')

    await kilos()
    expect(date()).toHaveAttribute('max', daysAgo(-1))
  })

  it('has a way back when it was deleted somewhere else', async () => {
    open('/body/weights/1')
    type(await kilos(), '79')
    answerSave = () => {
      stored = stored.slice(1)
      return problem(404, 'weight.notFound')
    }
    fireEvent.click(button('Save'))

    await title('Weight not found')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Back to the weights' }))
    await title('Weight')
  })

  it('shows other errors in the error page of the app', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(fetch).mockImplementation(async () => problem(500, 'server.error'))
    open('/body/weights/1')

    expect(await title('Something went wrong')).toBeInTheDocument()
  })
})

describe('deleting a weight', () => {
  it('asks first, and does nothing when the answer is no', async () => {
    open('/body/weights/2')
    await kilos()
    fireEvent.click(button('Delete the weight'))
    const dialog = screen.getByRole('dialog', { name: `Delete the weight of ${formatDate(daysAgo(10))}?` })
    expect(dialog).toHaveAccessibleDescription('It cannot be recovered.')

    fireEvent.click(button('Keep it'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saves()).toEqual([])
  })

  it("deletes it after a yes, and says that the machine's values go too", async () => {
    stored[0] = weight(1, daysAgo(0), 80.5, { composition })
    open('/body/weights/1')
    await kilos()
    fireEvent.click(button('Delete the weight'))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleDescription(/The values from the machine are deleted too/)
    answerSave = () => {
      stored = stored.slice(1)
      return new Response(null, { status: 204 })
    }

    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete the weight' }))

    await expectFocus(() => screen.getByText('The weight was deleted.'))
    expect(saves()).toEqual([{ method: 'DELETE', path: '/weights/1', body: undefined }])
  })

  it('shows a server that failed, and can try again', async () => {
    open('/body/weights/2')
    await kilos()
    answerSave = () => problem(500, 'server.error')
    fireEvent.click(button('Delete the weight'))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete the weight' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('unexpected error')
    expect(button('Delete the weight')).toBeEnabled()
  })
})
