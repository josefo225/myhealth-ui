import type { Page } from '@playwright/test'
import { skinfoldMethods } from './fakeProfile.ts'
import { fakeRecords } from './fakeRecords.ts'
import { daysAgo } from './fakeWeights.ts'

type Folds = Record<string, number | null>
type Session = ReturnType<typeof calculate>

const FOLDS = skinfoldMethods[1].maleFolds
const oneDecimal = (value: number) => Math.round(value * 10) / 10

/** What the API adds to the folds of a woman, with an invented formula: a method without all its folds has no result. */
function calculate(id: number, date: string, sent: Folds, version: number) {
  const folds: Folds = Object.fromEntries(FOLDS.map((fold) => [fold, sent[fold] ?? null]))
  const results = skinfoldMethods.flatMap(({ method, femaleFolds }) => {
    const values = femaleFolds.map((fold) => folds[fold])
    if (values.includes(null)) {
      return []
    }
    const fatPercent = oneDecimal(8 + values.reduce<number>((a, b) => a + Number(b), 0) / values.length)
    const fatKilos = oneDecimal(fatPercent * 0.72)
    return {
      method,
      fatPercent,
      leanPercent: oneDecimal(100 - fatPercent),
      fatKilos,
      leanKilos: oneDecimal(72 - fatKilos),
      outsideStudyAge: false,
      outsideFormula: false,
    }
  })
  return { id, date, folds, results, weightKilos: 72, weightDate: date, version }
}

/** One session every two weeks until today, with invented folds. Every third one is only for the shorter method. */
export function inventSkinfolds(count: number): Session[] {
  return Array.from({ length: count }, (_, index) => {
    const folds = FOLDS.map((fold, place) => [fold, oneDecimal(14 + place + index * 0.2 + Math.sin(index))])
    const sent: Folds = Object.fromEntries(folds)
    if (index % 3 === 1) {
      sent.chestMm = null
    }
    return calculate(index + 1, daysAgo(index * 14), sent, 0)
  })
}

/** Answers the calls about the skinfolds: see `fakeRecords`. */
export const fakeSkinfolds = (page: Page, initial: Session[]) =>
  fakeRecords(page, { path: 'skinfolds', group: 'folds', code: 'skinfold' }, initial, calculate)
