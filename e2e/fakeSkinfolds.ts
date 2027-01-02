import type { Page } from '@playwright/test'
import { headers, refuse, skinfoldMethods } from './fakeProfile.ts'
import { daysAgo, pageOf } from './fakeWeights.ts'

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

/**
 * Answers the calls about skinfolds in the browser, as the API does: pages, one session per day and versions. Call
 * it after `fakeProfile`, which answers the rest.
 */
export async function fakeSkinfolds(page: Page, initial: Session[]) {
  const backend = { sessions: initial }

  await page.route(/^http:\/\/localhost:8083\/api\/v1\/skinfolds/, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const id = Number(/\/skinfolds\/(\d+)$/.exec(url.pathname)?.[1])
    const found = backend.sessions.find((session) => session.id === id)
    if (id && !found) {
      return refuse(route, 404, { code: 'skinfold.notFound' })
    }
    if (request.method() === 'DELETE') {
      backend.sessions = backend.sessions.filter((session) => session !== found)
      return route.fulfill({ status: 204, headers })
    }
    if (request.method() === 'GET') {
      return route.fulfill({ json: found ?? pageOf(backend.sessions, url.searchParams), headers })
    }

    const { date, folds, version }: { date: string; folds: Folds; version?: number } = request.postDataJSON()
    if (backend.sessions.some((session) => session.date === date && session !== found)) {
      return refuse(route, 422, { code: 'skinfold.dateTaken', args: { date } })
    }
    if (found && found.version !== version) {
      return refuse(route, 409, { code: 'conflict.version' })
    }
    const saved = calculate(
      found?.id ?? 1000 + backend.sessions.length,
      date,
      folds,
      found ? found.version + 1 : 0,
    )
    backend.sessions = [...backend.sessions.filter((session) => session !== found), saved]
    return route.fulfill({ json: saved, headers })
  })
  return backend
}
