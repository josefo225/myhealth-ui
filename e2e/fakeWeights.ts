import type { Page } from '@playwright/test'
import { calculate, type Composition } from './fakeMachines.ts'
import { headers, refuse } from './fakeProfile.ts'

type Weight = {
  id: number
  date: string
  kilos: number
  bmi: number | null
  composition: Composition | null
  version: number
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** The day some days before today, on this computer. */
export function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
}

/** One weight every `step` days until today, going down slowly, with invented numbers. */
export function inventWeights(count: number, step: number): Weight[] {
  return Array.from({ length: count }, (_, index) => {
    const kilos = Math.round((72 + index * step * 0.02 + Math.sin(index) * 0.6) * 10) / 10
    const bmi = Math.round((kilos / 1.705 ** 2) * 10) / 10
    return { id: index + 1, date: daysAgo(index * step), kilos, bmi, composition: null, version: 0 }
  })
}

/**
 * Answers the calls about weights in the browser, as the API does: pages, one weight per day and versions. Call
 * it after `fakeProfile`, which answers the rest.
 */
export async function fakeWeights(page: Page, initial: Weight[]) {
  const backend = { weights: initial }

  await page.route(/^http:\/\/localhost:8083\/api\/v1\/weights/, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const id = Number(/\/weights\/(\d+)$/.exec(url.pathname)?.[1])
    const found = backend.weights.find((weight) => weight.id === id)
    if (id && !found) {
      return refuse(route, 404, { code: 'weight.notFound' })
    }
    if (request.method() === 'DELETE') {
      backend.weights = backend.weights.filter((weight) => weight !== found)
      return route.fulfill({ status: 204, headers })
    }
    if (request.method() === 'GET') {
      return route.fulfill({ json: found ?? list(backend.weights, url.searchParams), headers })
    }

    const { version, ...typed }: Omit<Weight, 'id' | 'bmi'> = request.postDataJSON()
    if (backend.weights.some((weight) => weight.date === typed.date && weight !== found)) {
      return refuse(route, 422, { code: 'weight.dateTaken', args: { date: typed.date } })
    }
    for (const [field, value] of Object.entries(typed.composition ?? {})) {
      if (/Kilos$|Liters$/.test(field) && Number(value) > typed.kilos) {
        return refuse(route, 422, { code: 'weight.partTooHeavy', args: { field, max: typed.kilos } })
      }
    }
    if (found && found.version !== version) {
      return refuse(route, 409, { code: 'conflict.version' })
    }
    const saved = {
      id: found?.id ?? 1000 + backend.weights.length,
      bmi: 24.8,
      ...typed,
      composition: typed.composition && calculate(typed.composition, typed.kilos),
      version: found ? version + 1 : 0,
    }
    backend.weights = [...backend.weights.filter((weight) => weight !== found), saved]
    return route.fulfill({ json: saved, headers })
  })
  return backend
}

function list(weights: Weight[], params: URLSearchParams) {
  const all = params.get('onlyWithComposition') !== 'true'
  return pageOf(all ? weights : weights.filter(({ composition }) => composition), params)
}

/** A page of records, the newest first, as the API gives every list with dates. */
export function pageOf(records: { date: string }[], params: URLSearchParams) {
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? '9999-12-31']
  const [size, number] = [Number(params.get('size') ?? 20), Number(params.get('page') ?? 0)]
  const found = records
    .filter(({ date }) => date >= from && date <= to)
    .toSorted((a, b) => b.date.localeCompare(a.date))
  return {
    content: found.slice(number * size, (number + 1) * size),
    page: { size, number, totalElements: found.length, totalPages: Math.ceil(found.length / size) },
  }
}
