import type { Page } from '@playwright/test'
import { fakeRecords } from './fakeRecords.ts'
import { daysAgo } from './fakeWeights.ts'

type Measures = Record<string, number | null>
type TapeRecord = ReturnType<typeof calculate>

/** Every measure, with an invented size. */
const SIZES = {
  waistCm: 74,
  hipsCm: 98,
  neckCm: 33,
  shouldersCm: 104,
  chestCm: 90,
  leftArmCm: 28,
  rightArmCm: 28.6,
  leftForearmCm: 23.5,
  rightForearmCm: 24,
  leftThighCm: 54,
  rightThighCm: 54.7,
  leftCalfCm: 36,
  rightCalfCm: 36.4,
}

/** What the API adds: the ratio, only with its two measures. */
function calculate(id: number, date: string, sent: Measures, version: number) {
  const measures: Measures = Object.fromEntries(Object.keys(SIZES).map((name) => [name, sent[name] ?? null]))
  const { waistCm, hipsCm } = measures
  const waistHipRatio = waistCm && hipsCm ? Math.round((waistCm / hipsCm) * 100) / 100 : null
  return { id, date, measures, waistHipRatio, version }
}

/** One record every two weeks until today, with every measure. Every third one is without the right side. */
export function inventTape(count: number): TapeRecord[] {
  return Array.from({ length: count }, (_, index) => {
    const sizes = Object.entries(SIZES)
      .filter(([name]) => index % 3 !== 1 || !name.startsWith('right'))
      .map(([name, size]) => [
        name,
        Math.round(size * (1 + index * 0.002 + Math.sin(index) * 0.004) * 10) / 10,
      ])
    return calculate(index + 1, daysAgo(index * 14), Object.fromEntries(sizes), 0)
  })
}

/** Answers the calls about the tape measures: see `fakeRecords`. */
export const fakeTape = (page: Page, initial: TapeRecord[]) =>
  fakeRecords(page, { path: 'tape-measures', group: 'measures', code: 'tapeMeasure' }, initial, calculate)
