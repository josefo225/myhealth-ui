import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userManager } from './auth/userManager.ts'
import { routes } from './routes.tsx'
import { jsonResponse, mockApi } from './test/api.ts'
import { fakeUser, logInAs } from './test/auth.ts'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

function mockSigninRedirect() {
  return vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
}

beforeEach(() => {
  mockApi(() => [200, {}])
})

describe('routes: login', () => {
  it('sends a visitor without a login to gatekeeper, coming back to the same page', async () => {
    const signinRedirect = mockSigninRedirect()

    renderAt('/foods?name=rice')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/foods?name=rice' }))
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it("shows the home page with the user's name to a logged-in user", async () => {
    await logInAs(fakeUser({ name: 'Ana Health' }))

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    expect(screen.getByText('Ana Health')).toBeInTheDocument()
  })

  it('completes the login on /callback and goes back to the page the user was on', async () => {
    const user = fakeUser({ state: '/?week=2026-12-28' })
    const callback = vi.spyOn(userManager, 'signinRedirectCallback').mockImplementation(async () => {
      await logInAs(user)
      return user
    })

    const router = renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    expect(callback).toHaveBeenCalledWith(expect.stringContaining('/callback?code=abc&state=xyz'))
    expect(router.state.location.pathname + router.state.location.search).toBe('/?week=2026-12-28')
  })

  it('shows "no access" with a logout button without the USER role, and never a new login', async () => {
    const signinRedirect = mockSigninRedirect()
    await logInAs(fakeUser({ roles: ['ADMIN'], email: 'bob@example.com' }))

    renderAt('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No access to myhealth' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/bob@example\.com does not have access to myhealth/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument()
    expect(signinRedirect).not.toHaveBeenCalled()
  })
})

describe('routes: login failure', () => {
  it('shows "login failed" when the callback fails, and "Try again" starts a clean login', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const signinRedirect = mockSigninRedirect()
    const callback = vi
      .spyOn(userManager, 'signinRedirectCallback')
      .mockRejectedValue(new Error('invalid_grant'))

    renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'Login failed' })).toBeInTheDocument()
    expect(signinRedirect).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledExactlyOnceWith({ state: '/' }))
    expect(callback).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled()
  })

  it('shows "login failed" when gatekeeper cannot be reached, and tries again for the same page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const signinRedirect = vi
      .spyOn(userManager, 'signinRedirect')
      .mockRejectedValue(new TypeError('Failed to fetch'))

    renderAt('/?week=2026-12-28')

    expect(await screen.findByRole('heading', { level: 1, name: 'Login failed' })).toBeInTheDocument()
    expect(signinRedirect).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledTimes(2))
    expect(signinRedirect).toHaveBeenLastCalledWith({ state: '/?week=2026-12-28' })
    // Still failing: the page stays, ready for another try.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled())
  })
})

describe('routes: pages', () => {
  it.each([
    [200, { heightCm: 175.5 }, 'Your profile is ready'],
    [404, { code: 'profile.notFound', requestId: 'req-1' }, 'You don’t have a profile yet'],
  ])('home: a %i for the profile', async (status, body, text) => {
    const fetchMock = mockApi(() => [status, body])
    await logInAs()

    renderAt('/')

    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      'http://myhealth.test/api/v1/profile',
      expect.anything(),
    )
  })

  it('shows "page not found" with a link to home for an address without a page', async () => {
    await logInAs()

    renderAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/')
  })

  it("shows why a page can't load, with the error id, and tries again for the same page", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const fetchMock = mockApi(() => [500, { code: 'server.error', requestId: 'req-9', detail: 'English' }])
    await logInAs()

    const router = renderAt('/?week=2026-12-28')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The server had an unexpected error. Try again later.',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-9')

    fetchMock.mockImplementation(async () => jsonResponse(200, {}))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Your profile is ready')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?week=2026-12-28')
  })

  it('shows that the backend cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    await logInAs()

    renderAt('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('The server could not be reached')
    // The user can leave while the backend is down.
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
    expect(screen.queryByRole('heading', { name: 'Login failed' })).not.toBeInTheDocument()
  })

  it('shows a general message for an error that is not from the API', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>'))
    await logInAs()

    renderAt('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('The page could not be shown. Try again.')
  })

  it('shows "no access" when the backend refuses the call, and never a new login', async () => {
    const signinRedirect = mockSigninRedirect()
    mockApi(() => [403, { code: 'auth.forbidden', requestId: 'req-1' }])
    await logInAs(fakeUser({ email: 'bob@example.com' }))

    renderAt('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No access to myhealth' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/bob@example\.com/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(signinRedirect).not.toHaveBeenCalled()
  })

  it('shows the error page, not a new login, when even a renewed token is refused', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const signinRedirect = mockSigninRedirect()
    vi.spyOn(userManager, 'signinSilent').mockResolvedValue(fakeUser())
    mockApi(() => [401, { code: 'auth.unauthenticated', requestId: 'req-7' }])
    await logInAs()

    renderAt('/')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not accept your login. Try again',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-7')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    expect(signinRedirect).not.toHaveBeenCalled()
  })

  it('shows "login failed" when a refused token cannot be renewed and gatekeeper is unreachable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockApi(() => [401, { code: 'auth.unauthenticated', requestId: 'req-1' }])
    vi.spyOn(userManager, 'signinSilent').mockRejectedValue(new TypeError('Failed to fetch'))
    vi.spyOn(userManager, 'signinRedirect').mockRejectedValue(new TypeError('Failed to fetch'))
    await logInAs()

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Login failed' })).toBeInTheDocument()
  })

  it('shows "logged out" when the session ends on the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockApi(() => [500, { code: 'server.error', requestId: 'req-1' }])
    await logInAs()
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })

    await act(() => userManager.removeUser())

    expect(
      await screen.findByRole('heading', { level: 1, name: 'You have been logged out' }),
    ).toBeInTheDocument()
  })
})

describe('routes: logout', () => {
  it('logs out through gatekeeper', async () => {
    const signoutRedirect = vi.spyOn(userManager, 'signoutRedirect').mockResolvedValue()
    await logInAs()
    renderAt('/more')

    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(signoutRedirect).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
  })

  it('says that the user is still logged in when the logout fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(userManager, 'signoutRedirect').mockRejectedValue(new TypeError('Failed to fetch'))
    await logInAs()
    renderAt('/more')

    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('You are still logged in')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })

  it('shows "logged out" when the token renewal fails, and logs in again from there', async () => {
    const signinRedirect = mockSigninRedirect()
    await logInAs()
    renderAt('/?week=2026-12-28')
    await screen.findByRole('heading', { level: 1, name: 'Today' })

    // The event oidc-client-ts raises when a renewal fails (faking a real one needs timers and the token endpoint).
    // oxlint-disable-next-line no-underscore-dangle
    await act(() => userManager.events._raiseSilentRenewError(new Error('invalid_grant')))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'You have been logged out' }),
    ).toBeInTheDocument()
    expect(signinRedirect).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/?week=2026-12-28' }))
  })
})
