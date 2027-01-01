import type { Page } from '@playwright/test'
import { headers, refuse } from './fakeProfile.ts'
import { daysAgo } from './fakeWeights.ts'

type Goal = {
  id: number
  type: string
  gramsPerWeek: number | null
  targetKcal: number
  startDate: string
}

const MIN_KCAL = 1200
const BURNED_KCAL = 1700

/** One goal every 30 days until `daysAgo(10)`, newest first, with invented numbers. */
export function inventGoals(count: number): Goal[] {
  return Array.from({ length: count }, (_, index) => ({
    id: count - index,
    type: index % 2 ? 'GAIN' : 'LOSE',
    gramsPerWeek: 250,
    targetKcal: index % 2 ? 1980 : 1430,
    startDate: daysAgo(10 + index * 30),
  }))
}

/**
 * Answers the calls about goals in the browser, as the API does: today's goal is replaced, and a loss faster than
 * the lowest target is limited. Call it after `fakeProfile`, which answers the rest.
 */
export async function fakeGoals(page: Page, initial: Goal[], belowLimit = false) {
  const backend = { goals: initial }

  await page.route(/^http:\/\/localhost:8083\/api\/v1\/goals/, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() === 'POST') {
      const typed: Omit<Goal, 'id'> = request.postDataJSON()
      if (typed.targetKcal < MIN_KCAL) {
        return refuse(route, 422, { code: 'goal.targetTooLow', args: { min: MIN_KCAL } })
      }
      const before = backend.goals.filter((goal) => goal.startDate !== typed.startDate)
      const saved = { ...typed, id: 1000 }
      backend.goals = [saved, ...before]
      return route.fulfill({ status: 201, json: saved, headers })
    }
    if (url.pathname.endsWith('/suggestion')) {
      return route.fulfill({ json: suggest(url.searchParams), headers })
    }
    if (url.pathname.endsWith('/current')) {
      const [current] = backend.goals
      return current
        ? route.fulfill({ json: { ...current, minTargetKcal: MIN_KCAL, belowLimit }, headers })
        : refuse(route, 404, { code: 'goal.notFound' })
    }
    const number = Number(url.searchParams.get('page') ?? 0)
    const { length } = backend.goals
    const content = backend.goals.slice(number * 20, (number + 1) * 20)
    const paging = { size: 20, number, totalElements: length, totalPages: Math.ceil(length / 20) }
    return route.fulfill({ json: { content, page: paging }, headers })
  })
  return backend
}

function suggest(query: URLSearchParams) {
  const type = query.get('type')
  const grams = type === 'MAINTAIN' ? null : Number(query.get('gramsPerWeek'))
  const change = type === 'LOSE' ? -(grams ?? 0) : (grams ?? 0)
  const exact = BURNED_KCAL + Math.round(change * 1.1)
  const limited = exact < MIN_KCAL
  return {
    type,
    gramsPerWeek: grams,
    burnedKcal: BURNED_KCAL,
    targetKcal: limited ? MIN_KCAL : exact,
    minTargetKcal: MIN_KCAL,
    limited,
    expectedGramsPerWeek: limited ? -450 : change,
    kilos: 72.5,
    weightDate: daysAgo(3),
  }
}
