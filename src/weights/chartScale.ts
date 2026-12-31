const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]
const MAX_INTERVALS = 5

/** Round numbers for the vertical axis, from below the lowest value to above the highest one. */
export function axisTicks(values: number[]): number[] {
  const lowest = Math.min(...values)
  const highest = Math.max(...values)
  if (lowest === highest) {
    // One weight, or all the same: in the middle.
    const middle = Math.round(lowest)
    return [middle - 1, middle, middle + 1]
  }
  const step = STEPS.find((candidate) => intervals(lowest, highest, candidate) <= MAX_INTERVALS) ?? 100
  const first = Math.floor(round(lowest / step))
  return Array.from({ length: intervals(lowest, highest, step) + 1 }, (_, index) =>
    round((first + index) * step),
  )
}

function intervals(lowest: number, highest: number, step: number): number {
  return Math.ceil(round(highest / step)) - Math.floor(round(lowest / step))
}

/** Without the tails of the floating point (0.1 × 3 = 0.30000000000000004). */
function round(value: number): number {
  return Number(value.toFixed(6))
}
