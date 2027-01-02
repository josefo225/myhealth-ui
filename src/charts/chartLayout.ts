import { toDayNumber } from '../components/days.ts'

export type ChartPoint = {
  id: number
  date: string
  /** One for each line. Null for a record without it: a gap in the line, never 0. */
  values: (number | null)[]
  /** What measured them. Where it changes, a jump may not be a real change, so the chart marks it. */
  source?: string
}

/**
 * Where a day and a value go, in percentages of the drawing. The distance between two points is the real one in days,
 * and all the lines share the vertical axis. Only for points with some value.
 */
export function layOut(points: ChartPoint[], from: string, to: string) {
  const ticks = axisTicks(points.flatMap(({ values }) => values).filter((value) => value !== null))
  const [lowest, highest] = [ticks[0], ticks[ticks.length - 1]]
  const [start, end] = [toDayNumber(from), toDayNumber(to)]
  return {
    ticks,
    x: (day: string) => ((toDayNumber(day) - start) / (end - start)) * 100,
    y: (value: number) => (1 - (value - lowest) / (highest - lowest)) * 100,
  }
}

/** Joins the records in a row that have the value. One alone is a dot. */
export function linePath(points: ChartPoint[], line: number, { x, y }: ReturnType<typeof layOut>): string {
  const positions = points.map(({ date, values }) => {
    const value = values[line]
    return value === null ? null : `${round(x(date))} ${round(y(value))}`
  })
  return positions
    .flatMap((position, index) => {
      if (position === null) {
        return []
      }
      return positions[index - 1] ? [`L${position}`] : [`M${position}`, `L${position}`]
    })
    .join('')
}

const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]
const MAX_INTERVALS = 5

/** Round numbers for the vertical axis, from below the lowest value to above the highest one. */
export function axisTicks(values: number[]): number[] {
  const lowest = Math.min(...values)
  const highest = Math.max(...values)
  if (lowest === highest) {
    // One value, or all the same: in the middle. A ratio, such as 0.85, needs smaller steps.
    const step = lowest < 3 ? 0.1 : 1
    const middle = Math.round(round(lowest / step))
    return [middle - 1, middle, middle + 1].map((count) => round(count * step))
  }
  const step = STEPS.find((candidate) => intervals(lowest, highest, candidate) <= MAX_INTERVALS) ?? 2000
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
