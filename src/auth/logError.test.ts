import { ErrorResponse } from 'oidc-client-ts'
import { expect, it, vi } from 'vitest'
import { logError } from './logError.ts'

it('logs the message of the error, never the tokens it carries', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const form = new URLSearchParams({ refresh_token: 'fake-refresh-token' })

  logError('Login failed', new ErrorResponse({ error: 'invalid_grant' }, form))

  expect(log).toHaveBeenCalledExactlyOnceWith('Login failed', 'ErrorResponse: invalid_grant')
})
