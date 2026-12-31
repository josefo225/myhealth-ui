import { expect, it } from 'vitest'
import { toNumber } from './toNumber.ts'

it.each([
  ['80.5', 80.5],
  ['80,5', 80.5],
  [' 170 ', 170],
  ['', null],
  [null, null],
  ['abc', null],
  ['1,2,3', null],
])('reads %j as %j', (typed, number) => {
  expect(toNumber(typed)).toBe(number)
})
