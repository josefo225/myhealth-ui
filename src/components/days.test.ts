import { afterEach, describe, expect, it, vi } from 'vitest'
import { fromDayNumber, monthsBefore, today, toDayNumber } from './days.ts'

afterEach(() => {
  vi.useRealTimers()
})

describe('today', () => {
  it('is the day of the device, also just before and after midnight', () => {
    vi.useFakeTimers()
    // Without a zone, both are the device's own time.
    vi.setSystemTime(new Date('2026-12-31T23:59:59'))
    expect(today()).toBe('2026-12-31')
    vi.setSystemTime(new Date('2027-01-01T00:00:01'))
    expect(today()).toBe('2027-01-01')
  })
})

describe('monthsBefore', () => {
  it.each([
    ['2026-12-31', 3, '2026-09-30'],
    ['2026-02-10', 3, '2025-11-10'],
    ['2026-05-31', 3, '2026-02-28'],
    ['2028-02-29', 12, '2027-02-28'],
    ['2026-12-31', 12, '2025-12-31'],
  ])('%s, %i months before, is %s', (day, months, expected) => {
    expect(monthsBefore(day, months)).toBe(expected)
  })
})

describe('day numbers', () => {
  it('measure the real distance between days, also when the clocks change', () => {
    expect(toDayNumber('2026-04-01') - toDayNumber('2026-03-01')).toBe(31)
    expect(toDayNumber('2027-01-01') - toDayNumber('2026-12-31')).toBe(1)
    expect(fromDayNumber(toDayNumber('2026-10-25'))).toBe('2026-10-25')
  })
})
