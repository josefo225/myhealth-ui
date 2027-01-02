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

it('puts two lines on one axis, by their real days, with a gap and a dot for a value alone', () => {
  const points: ChartPoint[] = [
    { id: 1, date: '2026-01-01', values: [20, 10] },
    { id: 2, date: '2026-01-03', values: [18, null] },
    { id: 3, date: '2026-01-11', values: [null, 12] },
  ]
  const layout = layOut(points, '2026-01-01', '2026-01-11')

  expect(layout.ticks).toEqual([10, 12, 14, 16, 18, 20])
  expect(linePath(points, 0, layout)).toBe('M0 0L0 0L20 20')
  expect(linePath(points, 1, layout)).toBe('M0 100L0 100M100 80L100 80')
})
