import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../routes.tsx'
import { mockApi } from '../test/api.ts'
import { fakeUser, logInAs } from '../test/auth.ts'
import { AppLayout } from './AppLayout.tsx'

async function renderLoggedInAt(path: string, appRoutes: RouteObject[] = routes) {
  await logInAs(fakeUser({ name: 'Ana Health', email: 'ana@example.com' }))
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const section = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name })

beforeEach(() => {
  mockApi(() => [200, {}])
})

describe('AppLayout', () => {
  it('navigates between the sections, marking the current one', async () => {
    await renderLoggedInAt('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    expect(section('Today')).toHaveAttribute('aria-current', 'page')
    expect(section('More')).not.toHaveAttribute('aria-current')

    fireEvent.click(section('More'))

    expect(await screen.findByRole('heading', { level: 1, name: 'More' })).toBeInTheDocument()
    expect(section('More')).toHaveAttribute('aria-current', 'page')
    expect(section('Today')).not.toHaveAttribute('aria-current')
  })

  it('shows the theme, the account and "Log out" in More', async () => {
    await renderLoggedInAt('/more')

    expect(await screen.findByRole('button', { name: 'Light theme' })).toBeInTheDocument()
    expect(screen.getByText('Ana Health')).toBeInTheDocument()
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('keeps the navigation on an address without a page', async () => {
    await renderLoggedInAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(section('Today')).not.toHaveAttribute('aria-current')
  })

  it('has a skip link to the page content', async () => {
    await renderLoggedInAt('/')

    expect(await screen.findByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  it('shows "Loading…" while the next page loads, keeping the current one', async () => {
    const pending: (() => void)[] = []
    const router = await renderLoggedInAt('/', [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <h1>First</h1> },
          {
            path: 'slow',
            loader: () => new Promise<null>((resolve) => pending.push(() => resolve(null))),
            element: <h1>Slow</h1>,
          },
        ],
      },
    ])
    await screen.findByRole('heading', { level: 1, name: 'First' })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    void router.navigate('/slow')

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading…'))
    expect(screen.getByRole('heading', { level: 1, name: 'First' })).toBeInTheDocument()

    pending.forEach((finish) => finish())

    expect(await screen.findByRole('heading', { level: 1, name: 'Slow' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
