import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { jsonResponse } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import { expectFocus } from '../test/focus.ts'
import { answerRecords } from '../test/records.ts'
import { answerSkinfolds } from '../test/skinfolds.ts'
import { machines } from '../test/weights.ts'
import type { Profile } from './types.ts'

const ana: Profile = {
  heightCm: 170.5,
  birthDate: '1990-01-15',
  sex: 'FEMALE',
  activityLevel: 'LIGHT_MOVEMENT',
  machines: ['INBODY'],
  skinfoldMethods: ['JACKSON_POLLOCK_3'],
  tapeMeasures: true,
  version: 4,
}

const notFound = () => jsonResponse(404, { code: 'profile.notFound', requestId: 'req-1' })

/** The backend: the profile it has now, and its answer to the next save. */
let stored: Profile | null
let answerSave: (body: Profile) => Response
const saves: { method: string; body: unknown }[] = []

beforeEach(async () => {
  stored = ana
  saves.length = 0
  answerSave = (body) => {
    stored = { ...body, version: (stored?.version ?? -1) + 1 }
    return jsonResponse(200, stored)
  }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    if (String(url).includes('/weights')) {
      const page = { size: 20, number: 0, totalElements: 0, totalPages: 0 }
      return jsonResponse(200, { content: [], page })
    }
    if (String(url).includes('/tape-measures')) {
      return answerRecords([], new URL(String(url)), 'tapeMeasure.notFound')
    }
    if (String(url).includes('/skinfold')) {
      return answerSkinfolds([], new URL(String(url)))
    }
    if (String(url).endsWith('/machines')) {
      return jsonResponse(200, machines)
    }
    if (init?.method === 'GET') {
      return stored ? jsonResponse(200, stored) : notFound()
    }
    const body: Profile = JSON.parse(String(init?.body))
    saves.push({ method: String(init?.method), body })
    return answerSave(body)
  })
  await logInAs()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const serverError = () => jsonResponse(500, { code: 'server.error', requestId: 'req-6' })
const height = () => screen.findByRole('textbox', { name: 'Height (cm)' })
const birthDate = () => screen.getByLabelText('Birth date')
const option = (name: RegExp) => screen.getByRole('radio', { name })
const box = (name: RegExp) => screen.getByRole('checkbox', { name })
const saveButton = () => screen.getByRole('button', { name: 'Save' })
const more = () => screen.getByRole('link', { name: 'More' })
const browserAsks = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })

describe('the first profile', () => {
  beforeEach(() => {
    stored = null
  })

  it('opens from the home page, creates the profile and goes to the weights', async () => {
    const router = open('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Create your profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/more/profile')
    expect(saveButton()).toBeDisabled()

    type(await height(), '170,5')
    type(birthDate(), '1990-01-15')
    fireEvent.click(option(/^Female/))
    fireEvent.click(option(/^Light movement/))
    fireEvent.click(saveButton())

    expect(await screen.findByRole('heading', { level: 1, name: 'Weight' })).toBeInTheDocument()
    await expectFocus(() => screen.getByText(/^Your profile was created\./))
    expect(saves).toEqual([
      {
        method: 'POST',
        body: {
          heightCm: 170.5,
          birthDate: '1990-01-15',
          sex: 'FEMALE',
          activityLevel: 'LIGHT_MOVEMENT',
          machines: [],
          skinfoldMethods: [],
          tapeMeasures: false,
        },
      },
    ])
  })

  it('leaves More available', async () => {
    open('/more')

    expect(await screen.findByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('becomes an edit, with what was typed, when it already exists', async () => {
    open('/more/profile')
    type(await height(), '180')
    type(birthDate(), '1990-01-15')
    fireEvent.click(option(/^Female/))
    fireEvent.click(option(/^On your feet/))
    answerSave = () => {
      stored = ana // created on another device meanwhile
      return jsonResponse(422, { code: 'profile.exists', requestId: 'req-2' })
    }
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('You already have a profile.')
    expect(screen.getByRole('alert')).toHaveTextContent('What you typed is still here')
    expect(await height()).toHaveValue('180')
    expect(option(/^On your feet/)).toBeChecked()

    answerSave = () => jsonResponse(200, ana)
    fireEvent.click(saveButton())

    const body = { ...ana, heightCm: 180, activityLevel: 'ON_YOUR_FEET' }
    await waitFor(() => expect(saves.at(-1)).toEqual({ method: 'PUT', body }))
  })
})

describe('editing the profile', () => {
  it('opens from More with the saved values', async () => {
    open('/more')
    fireEvent.click(await screen.findByRole('link', { name: 'Open the profile' }))

    expect(await height()).toHaveValue('170.5')
    expect(birthDate()).toHaveValue('1990-01-15')
    expect(option(/^Female/)).toBeChecked()
    expect(option(/^Light movement/)).toBeChecked()
  })

  it('asks for the machines, and keeps them in the order of the list', async () => {
    stored = { ...ana, machines: ['OTHER', 'INBODY'] }
    open('/more/profile')
    await height()
    expect(box(/^InBody/)).toBeChecked()
    expect(box(/^SmartBody/)).not.toBeChecked()
    expect(box(/^Another machine/)).toBeChecked()
    expect(saveButton()).toBeDisabled()

    fireEvent.click(box(/^SmartBody/))
    fireEvent.click(box(/^InBody/))
    fireEvent.click(saveButton())

    await screen.findByText('Your profile was saved.')
    expect(saves).toEqual([{ method: 'PUT', body: { ...ana, machines: ['SMARTBODY', 'OTHER'] } }])

    fireEvent.click(box(/^SmartBody/))
    fireEvent.click(box(/^Another machine/))
    fireEvent.click(saveButton())
    await waitFor(() => expect(saves.at(-1)?.body).toMatchObject({ machines: [] }))
  })

  it('asks for the skinfold methods, with the folds of the chosen sex', async () => {
    stored = null
    open('/')
    await height()
    const three = screen.getByRole('checkbox', { name: /^Jackson-Pollock, 3\u00a0folds/ })
    expect(three).not.toBeChecked()
    expect(screen.queryByText(/Triceps/)).not.toBeInTheDocument()

    fireEvent.click(option(/^Male/))
    expect(screen.getByText('Chest, Abdomen, Thigh')).toBeInTheDocument()
    fireEvent.click(option(/^Female/))
    expect(screen.getByText('Triceps, Suprailiac, Thigh')).toBeInTheDocument()

    type(await height(), '170.5')
    type(birthDate(), '1990-01-15')
    fireEvent.click(option(/^Light movement/))
    fireEvent.click(box(/^Jackson-Pollock, 7\u00a0folds/))
    fireEvent.click(three)
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(saves.at(-1)?.body).toMatchObject({
        skinfoldMethods: ['JACKSON_POLLOCK_3', 'JACKSON_POLLOCK_7'],
      }),
    )
  })

  it('asks whether the user measures with a tape', async () => {
    open('/more/profile')
    await height()
    const tape = box(/^I use a tape measure/)
    expect(tape).toBeChecked()
    fireEvent.click(tape)
    fireEvent.click(saveButton())
    await screen.findByText('Your profile was saved.')
    expect(saves).toEqual([{ method: 'PUT', body: { ...ana, tapeMeasures: false } }])

    fireEvent.click(tape)
    fireEvent.click(saveButton())
    await waitFor(() => expect(saves.at(-1)?.body).toMatchObject({ tapeMeasures: true }))
  })

  it('enables Save only while something differs from the saved profile', async () => {
    open('/more/profile')
    expect(await height()).toHaveValue('170.5')
    expect(saveButton()).toBeDisabled()

    type(await height(), '171')
    expect(saveButton()).toBeEnabled()

    type(await height(), '170,5')
    expect(saveButton()).toBeDisabled()
  })

  it('sends back everything the form does not ask, and confirms', async () => {
    open('/more/profile')
    type(await height(), '171,5')
    fireEvent.click(saveButton())

    await expectFocus(() => screen.getByText('Your profile was saved.'))
    expect(saves).toEqual([{ method: 'PUT', body: { ...ana, heightCm: 171.5 } }])
    // As the backend has it now: nothing left to save.
    expect(await height()).toHaveValue('171.5')
    expect(saveButton()).toBeDisabled()
  })

  it('shows a field error next to its field and moves the focus there', async () => {
    open('/more/profile')
    type(await height(), '300')
    answerSave = () =>
      jsonResponse(400, {
        code: 'request.validation',
        requestId: 'req-3',
        errors: {
          heightCm: { code: 'DecimalMax', message: 'English', args: { value: '250', inclusive: true } },
        },
      })
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Error id: req-3')
    expect(await height()).toHaveAccessibleDescription(/Must be 250 or less\./)
    await expectFocus(() => height())
    expect(await height()).toHaveValue('300')
  })

  it('shows the error of the age next to the birth date', async () => {
    open('/more/profile')
    await height()
    type(birthDate(), '2020-01-01')
    answerSave = () =>
      jsonResponse(422, { code: 'profile.age', args: { min: 18, max: 120 }, requestId: 'req-4' })
    fireEvent.click(saveButton())

    await screen.findByRole('alert')
    expect(birthDate()).toHaveAccessibleDescription(
      'The age must be from 18 to 120 years. Check the birth date.',
    )
    await expectFocus(() => birthDate())
    expect(birthDate()).toHaveValue('2020-01-01')
  })

  it('keeps what was typed after a conflict, loads the rest and saves with the new version', async () => {
    open('/more/profile')
    type(await height(), '180')
    const other: Profile = { ...ana, activityLevel: 'ON_YOUR_FEET', machines: [], version: 5 }
    answerSave = () => {
      stored = other
      return jsonResponse(409, { code: 'conflict.version', requestId: 'req-5' })
    }
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('This was changed somewhere else.')
    expect(await height()).toHaveValue('180')
    expect(option(/^On your feet/)).toBeChecked()
    await expectFocus(() => saveButton())

    answerSave = () => jsonResponse(200, other)
    fireEvent.click(saveButton())

    await waitFor(() => expect(saves.at(-1)?.body).toEqual({ ...other, heightCm: 180 }))
  })

  it('keeps the form when the backend cannot be reached', async () => {
    open('/more/profile')
    type(await height(), '180')
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'))
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('The server could not be reached')
    expect(await height()).toHaveValue('180')
    expect(saveButton()).toBeEnabled()
  })
})

describe('a server that fails while saving', () => {
  it('keeps the form with what was typed, also when loading would fail', async () => {
    open('/more/profile')
    type(await height(), '180')
    vi.mocked(fetch).mockImplementation(async () => serverError())
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server had an unexpected error. Try again',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-6')
    expect(await height()).toHaveValue('180')
    await expectFocus(() => saveButton())
  })

  it('says that an edit is already saved when the failed try did save it', async () => {
    open('/more/profile')
    type(await height(), '180')
    answerSave = (body) => {
      stored = { ...body, version: 5 }
      return serverError()
    }
    fireEvent.click(saveButton())
    await screen.findByText(/unexpected error/)

    answerSave = () => jsonResponse(409, { code: 'conflict.version', requestId: 'req-7' })
    fireEvent.click(saveButton())

    expect(await screen.findByText('What you typed is already saved.')).toBeInTheDocument()
    await expectFocus(() => screen.getByRole('alert'))
    expect(await height()).toHaveValue('180')
    expect(saveButton()).toBeDisabled()
  })

  it('says the same of a new profile', async () => {
    stored = null
    open('/more/profile')
    type(await height(), '180')
    type(birthDate(), '1990-01-15')
    fireEvent.click(option(/^Female/))
    fireEvent.click(option(/^On your feet/))
    answerSave = (body) => {
      stored = { ...body, version: 0 }
      return serverError()
    }
    fireEvent.click(saveButton())
    await screen.findByText(/unexpected error/)
    expect(option(/^On your feet/)).toBeChecked()

    answerSave = () => jsonResponse(422, { code: 'profile.exists', requestId: 'req-7' })
    fireEvent.click(saveButton())

    expect(await screen.findByText('What you typed is already saved.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument()
    expect(await height()).toHaveValue('180')
  })
})

describe('leaving with unsaved changes', () => {
  it('asks first: stays with the changes, or leaves without them', async () => {
    const router = open('/more/profile')
    type(await height(), '180')

    fireEvent.click(more())
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await height()).toHaveValue('180')

    fireEvent.click(more())
    fireEvent.click(await screen.findByRole('button', { name: 'Leave without saving' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'More' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/more')
    expect(saves).toEqual([])
  })

  it('makes the browser ask before closing the tab, only with changes', async () => {
    open('/more/profile')
    await height()
    expect(browserAsks()).toBe(false)

    type(await height(), '180')
    expect(browserAsks()).toBe(true)
  })

  it('does not ask without changes', async () => {
    open('/more/profile')
    await height()

    fireEvent.click(more())

    expect(await screen.findByRole('heading', { level: 1, name: 'More' })).toBeInTheDocument()
  })
})
