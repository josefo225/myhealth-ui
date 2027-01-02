import { expect, it } from 'vitest'
import { axisTicks, layOut, linePath, type ChartPoint } from './chartLayout.ts'

it.each([
  ['one weight', [80.4], [79, 80, 81]],
  ['equal weights', [80, 80, 80], [79, 80, 81]],
  ['a small change', [80.1, 80.4], [80.1, 80.2, 80.3, 80.4]],
  ['some kilos', [78.35, 82.9], [78, 79, 80, 81, 82, 83]],
  ['one ratio', [0.85], [0.8, 0.9, 1]],
  ['ratios', [0.84, 0.87], [0.84, 0.85, 0.86, 0.87]],
  ['calories', [1480, 1755.5], [1400, 1500, 1600, 1700, 1800]],
  ['the limits of the API', [30, 300], [0, 100, 200, 300]],
])('%s', (_, values, ticks) => {
  expect(axisTicks(values)).toEqual(ticks)
})

/** One every two days. */
const points = (...values: ChartPoint['values'][]): ChartPoint[] =>
  values.map((each, index) => ({ id: index, date: `2026-01-0${1 + index * 2}`, values: each }))

it('puts two lines on one axis, and each one joins its own values', () => {
  const both = points([20, 10], [18, null], [16, 12])
  const layout = layOut(both, '2026-01-01', '2026-01-05')

  expect(layout.ticks).toEqual([10, 12, 14, 16, 18, 20])
  expect(linePath(both, 0, layout)).toBe('M0 0L0 0L50 20L100 40')
  expect(linePath(both, 1, layout)).toBe('M0 100L0 100L100 80')
})

it.each([
  ['in the middle', [[20], [null], [null], [10]], 'M0 0L0 0L100 100'],
  ['at the start', [[null], [20], [10], [10]], 'M33.333333 0L33.333333 0L66.666667 100L100 100'],
  ['at the end', [[20], [10], [10], [null]], 'M0 0L0 0L33.333333 100L66.666667 100'],
  ['everywhere but one, which is a dot', [[null], [20], [null], [null]], 'M33.333333 50L33.333333 50'],
])('has no point for a missing value %s', (_, values, path) => {
  const some = points(...values)
  expect(linePath(some, 0, layOut(some, '2026-01-01', '2026-01-07'))).toBe(path)
})
