import { expect, it } from 'vitest'
import { axisTicks } from './chartScale.ts'

it.each([
  ['one weight', [80.4], [79, 80, 81]],
  ['equal weights', [80, 80, 80], [79, 80, 81]],
  ['a small change', [80.1, 80.4], [80.1, 80.2, 80.3, 80.4]],
  ['some kilos', [78.35, 82.9], [78, 79, 80, 81, 82, 83]],
  ['the limits of the API', [30, 300], [0, 100, 200, 300]],
])('%s', (_, values, ticks) => {
  expect(axisTicks(values)).toEqual(ticks)
})
