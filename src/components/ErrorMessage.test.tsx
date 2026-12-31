import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from './ErrorMessage.tsx'

it('announces the translated message with the error id', () => {
  const error = new ApiError({
    status: 422,
    code: 'weight.dateTaken',
    args: { date: '2026-01-05' },
    requestId: 'req-123',
  })

  render(<ErrorMessage error={error} />)

  const alert = screen.getByRole('alert')
  expect(alert).toHaveTextContent('You already have a weight on 2026-01-05')
  expect(alert).toHaveTextContent('Error id: req-123')
})
