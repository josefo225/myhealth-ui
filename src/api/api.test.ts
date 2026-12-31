import { ErrorResponse } from 'oidc-client-ts'
import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userManager } from '../auth/userManager.ts'
import { LoginError } from '../auth/LoginError.ts'
import { jsonResponse } from '../test/api.ts'
import { fakeUser, logInAs } from '../test/auth.ts'
import { api } from './api.ts'
import { ApiError } from './ApiError.ts'

const base = 'http://myhealth.test/api/v1'

function mockFetch(...responses: Response[]) {
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response)
  }
  return fetchMock
}

function sentRequest(fetchMock: ReturnType<typeof mockFetch>, call = 0) {
  const [url, init] = fetchMock.mock.calls[call]
  return { url: String(url), init: init ?? {}, headers: new Headers(init?.headers) }
}

async function apiErrorFrom(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.catch((caught: unknown) => caught)
  if (!(error instanceof ApiError)) {
    throw new Error(`Expected an ApiError, got ${String(error)}`)
  }
  return error
}

describe('api', () => {
  beforeEach(async () => {
    await logInAs(fakeUser())
  })

  it('sends a GET with the token, a request id and the query, and reads the JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { content: [] }))
    const user = await userManager.getUser()

    const data = await api.get('/foods', {
      query: { name: 'rice', active: true, unit: '', page: undefined },
    })

    expect(data).toEqual({ content: [] })
    const { url, init, headers } = sentRequest(fetchMock)
    expect(url).toBe(`${base}/foods?name=rice&active=true`)
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe(`Bearer ${user?.access_token}`)
    expect(headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(headers.get('Content-Type')).toBeNull()
    expect(init.body).toBeUndefined()
  })

  it('sends a new request id with every request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}), jsonResponse(200, {}))

    await api.get('/foods')
    await api.get('/foods')

    expect(sentRequest(fetchMock, 0).headers.get('X-Request-Id')).not.toBe(
      sentRequest(fetchMock, 1).headers.get('X-Request-Id'),
    )
  })

  it('sends the body as JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { active: false }))

    await api.patch('/foods/1/active', { active: false, version: 3 })

    const { init, headers } = sentRequest(fetchMock)
    expect(init.method).toBe('PATCH')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"active":false,"version":3}')
  })

  it('accepts an empty answer to a DELETE', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))

    await expect(api.delete('/weights/7')).resolves.toBeUndefined()
    expect(sentRequest(fetchMock).init.method).toBe('DELETE')
  })

  it('passes the signal, so leaving the page cancels the request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}))
    const controller = new AbortController()

    await api.get('/foods', { signal: controller.signal })

    expect(sentRequest(fetchMock).init.signal).toBe(controller.signal)
  })

  it('turns a Problem Details answer into an ApiError', async () => {
    mockFetch(
      jsonResponse(422, {
        status: 422,
        detail: 'Target too low',
        code: 'goal.targetTooLow',
        args: { min: 1200 },
        requestId: 'req-1',
      }),
    )

    const error = await apiErrorFrom(api.post('/goals', { targetKcal: 900 }))

    expect(error).toMatchObject({
      status: 422,
      code: 'goal.targetTooLow',
      args: { min: 1200 },
      requestId: 'req-1',
      detail: 'Target too low',
      fieldErrors: {},
    })
  })

  it('reads the field errors of a validation error', async () => {
    mockFetch(
      jsonResponse(400, {
        code: 'request.validation',
        requestId: 'req-2',
        errors: {
          name: { code: 'NotBlank', message: 'must not be blank' },
          portions: {
            code: 'Size',
            message: 'size must be between 0 and 30',
            args: { min: 0, max: 30 },
          },
        },
      }),
    )

    const error = await apiErrorFrom(api.post('/foods', {}))

    expect(error.fieldErrors).toEqual({
      name: { code: 'NotBlank', message: 'must not be blank', args: {} },
      portions: {
        code: 'Size',
        message: 'size must be between 0 and 30',
        args: { min: 0, max: 30 },
      },
    })
  })

  it('uses its own request id and a code from the status when the body is not Problem Details', async () => {
    const fetchMock = mockFetch(new Response('<html>Bad gateway</html>', { status: 502 }))

    const error = await apiErrorFrom(api.get('/foods'))

    expect(error).toMatchObject({ status: 502, code: 'server.error', detail: undefined })
    expect(error.requestId).toBe(sentRequest(fetchMock).headers.get('X-Request-Id'))
  })

  it('logs a code without a translation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockFetch(jsonResponse(422, { code: 'food.somethingNew', requestId: 'req-3' }))

    await apiErrorFrom(api.get('/foods'))

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('food.somethingNew'))
  })

  it('fails with network.unavailable when the backend cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await apiErrorFrom(api.get('/foods'))

    expect(error).toMatchObject({ status: 0, code: 'network.unavailable' })
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('lets a cancelled request fail as cancelled', async () => {
    const controller = new AbortController()
    controller.abort()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'))

    await expect(api.get('/foods', { signal: controller.signal })).rejects.toThrow('Aborted')
  })

  it('on a 401 renews the token once and repeats the request with the new one', async () => {
    const renewed = fakeUser()
    const signinSilent = vi.spyOn(userManager, 'signinSilent').mockResolvedValue(renewed)
    const fetchMock = mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(200, { id: 1 }),
    )

    await expect(api.get('/foods/1')).resolves.toEqual({ id: 1 })

    expect(signinSilent).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(sentRequest(fetchMock, 1).headers.get('Authorization')).toBe(`Bearer ${renewed.access_token}`)
  })

  it('sends the user to the login when the renewal fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const form = new URLSearchParams({ refresh_token: 'fake-refresh-token' })
    vi.spyOn(userManager, 'signinSilent').mockRejectedValue(
      new ErrorResponse({ error: 'invalid_grant' }, form),
    )
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    const fetchMock = mockFetch(jsonResponse(401, { code: 'auth.unauthenticated' }))

    void api.get('/foods')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/' }))
    expect(fetchMock).toHaveBeenCalledOnce()
    // Only the message: the error carries the refresh token.
    expect(logged).toHaveBeenCalledExactlyOnceWith('Token renewal failed', 'ErrorResponse: invalid_grant')
  })

  it('fails without a new login when the renewed token is refused too: it would never end', async () => {
    const signinSilent = vi.spyOn(userManager, 'signinSilent').mockResolvedValue(fakeUser())
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    const fetchMock = mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated', requestId: 'req-6' }),
      jsonResponse(401, { code: 'auth.unauthenticated', requestId: 'req-7' }),
    )

    const error = await apiErrorFrom(api.get('/profile'))

    expect(error).toMatchObject({ status: 401, code: 'auth.unauthenticated', requestId: 'req-7' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(signinSilent).toHaveBeenCalledOnce()
    expect(signinRedirect).not.toHaveBeenCalled()
  })

  it('shares one renewal between calls refused at the same time: a refresh token works only once', async () => {
    const signinSilent = vi.spyOn(userManager, 'signinSilent').mockResolvedValue(fakeUser())
    mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(200, { id: 1 }),
      jsonResponse(200, { id: 1 }),
    )

    await Promise.all([api.get('/profile'), api.get('/foods')])

    expect(signinSilent).toHaveBeenCalledOnce()
  })

  it('fails with a LoginError when the renewal fails and gatekeeper cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(userManager, 'signinSilent').mockRejectedValue(new TypeError('Failed to fetch'))
    vi.spyOn(userManager, 'signinRedirect').mockRejectedValue(new TypeError('Failed to fetch'))
    mockFetch(jsonResponse(401, { code: 'auth.unauthenticated' }))

    await expect(api.get('/profile')).rejects.toBeInstanceOf(LoginError)
  })

  it('on a 403 fails with auth.forbidden, without a new login', async () => {
    const signinSilent = vi.spyOn(userManager, 'signinSilent')
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect')
    const fetchMock = mockFetch(jsonResponse(403, { code: 'auth.forbidden', requestId: 'req-4' }))

    const error = await apiErrorFrom(api.get('/profile'))

    expect(error).toMatchObject({ status: 403, code: 'auth.forbidden' })
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(signinSilent).not.toHaveBeenCalled()
    expect(signinRedirect).not.toHaveBeenCalled()
  })

  it('never logs the token', async () => {
    const logs = (['error', 'warn', 'log', 'info', 'debug'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    )
    const user = await userManager.getUser()
    mockFetch(jsonResponse(422, { code: 'food.somethingNew', requestId: 'req-5' }))

    await apiErrorFrom(api.get('/foods'))

    const logged = JSON.stringify(logs.flatMap((log) => log.mock.calls))
    expect(logged).toContain('food.somethingNew')
    expect(logged).not.toContain(user?.access_token)
  })
})
