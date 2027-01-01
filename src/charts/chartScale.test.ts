import { expect, it } from 'vitest'
import { axisTicks } from './chartScale.ts'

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
