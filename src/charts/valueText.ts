/** A line of a chart, and its column in the list. */
export type ValueLine<Item> = {
  name: string
  /** For a card, which is narrow. */
  short?: string
  /** '' for a value without a unit. */
  unit: string
  /** Instead of the ones of its unit. */
  decimals?: number
  read: (item: Item) => number | null
}

/** The decimals of a list, so its numbers line up. Any other value is shown as it came. */
const DECIMALS: Partial<Record<string, number>> = { '%': 1, kg: 2, L: 2, cm: 1 }

/** "Water (L)". */
export function labelWithUnit(name: string, unit: string): string {
  return unit ? `${name} (${unit})` : name
}

/** '–' without a value: never 0. */
export function formatValue(value: number | null, unit: string, decimals = DECIMALS[unit]): string {
  if (value === null) {
    return '–'
  }
  return decimals === undefined ? String(value) : value.toFixed(decimals)
}

/** "46.20 L". */
export function formatWithUnit(value: number | null, unit: string, decimals?: number): string {
  const text = formatValue(value, unit, decimals)
  return value === null || !unit ? text : `${text}\u00a0${unit}`
}
