import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from './ThemeToggle.tsx'

afterEach(() => {
  delete document.documentElement.dataset.theme
  localStorage.clear()
})

describe('ThemeToggle', () => {
  it('starts dark, switches to light and back, and keeps the choice in this device', () => {
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Light theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('myhealth.theme')).toBe('light')

    fireEvent.click(screen.getByRole('button', { name: 'Dark theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('myhealth.theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Light theme' })).toBeInTheDocument()
  })

  it('still switches when the storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Light theme' }))

    expect(screen.getByRole('button', { name: 'Dark theme' })).toBeInTheDocument()
  })
})
