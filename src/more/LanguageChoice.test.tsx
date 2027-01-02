import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { LanguageChoice } from './LanguageChoice.tsx'

const reload = vi.fn<() => void>()

function renderChoice() {
  // jsdom can't load a page again.
  vi.stubGlobal('location', { reload })
  render(<LanguageChoice />)
  expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-current', 'true')
  expect(screen.getByRole('button', { name: 'Español' })).not.toHaveAttribute('aria-current')
}

afterEach(() => {
  vi.unstubAllGlobals()
  reload.mockReset()
  localStorage.clear()
})

it('keeps the chosen language in this device and opens the page again', () => {
  reload.mockImplementation(() => expect(localStorage.getItem('myhealth.language')).toBe('es'))
  renderChoice()

  fireEvent.click(screen.getByRole('button', { name: 'Español' }))

  expect(reload).toHaveBeenCalledOnce()
  expect(localStorage.getItem('myhealth.language')).toBe('es')
})

it('does not fail when the storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  renderChoice()

  fireEvent.click(screen.getByRole('button', { name: 'Español' }))

  expect(reload).toHaveBeenCalledOnce()
})
