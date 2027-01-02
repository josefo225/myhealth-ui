import { toNumber } from '../components/toNumber.ts'
import type { Portion } from './types.ts'

/** A portion in the form. */
export type PortionRow = {
  /** Only for the form. */
  id: number
  name: string
  /** Null in the suggested one, which has the amount of the label until the user changes something in it. */
  amount: string | null
}

export const toRows = (portions: Portion[]): PortionRow[] =>
  portions.map(({ name, amount }, id) => ({ id, name, amount: String(amount) }))

/** The one suggested for a new food, whose text is saved as it is: never translated later. */
export const suggestedRow = (name: string): PortionRow => ({ id: -1, name, amount: null })

/** Whether the form has it: a label "per 100" needs no suggestion. */
export function isShown({ amount }: PortionRow, labelAmount: string): boolean {
  const label = toNumber(labelAmount)
  return amount !== null || (label !== null && label !== 100)
}

/** To compare: "80,5" is the same as "80.5". */
export const toKey = (rows: PortionRow[], labelAmount: string): string =>
  JSON.stringify(
    rows.map(({ name, amount }) => [name.trim(), toNumber(amount ?? labelAmount) ?? amount?.trim()]),
  )
