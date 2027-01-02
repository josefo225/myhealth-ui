import type { Page } from '@playwright/test'
import { headers, refuse } from './fakeProfile.ts'
import { pageOf } from './fakeWeights.ts'

type BodyRecord = { id: number; date: string; version: number }
type Numbers = Record<string, number | null>

/**
 * Answers the calls about the records of one path in the browser, as the API does: pages, one record per day and
 * versions. Call it after `fakeProfile`, which answers the rest. `calculate` is what the API adds to the numbers.
 */
export async function fakeRecords<Item extends BodyRecord>(
  page: Page,
  { path, group, code }: { path: string; group: string; code: string },
  initial: Item[],
  calculate: (id: number, date: string, sent: Numbers, version: number) => Item,
) {
  const backend = { records: initial }

  await page.route(new RegExp(`^http://localhost:8083/api/v1/${path}(/|\\?|$)`), async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const id = Number(/\/(\d+)$/.exec(url.pathname)?.[1])
    const found = backend.records.find((record) => record.id === id)
    if (id && !found) {
      return refuse(route, 404, { code: `${code}.notFound` })
    }
    if (request.method() === 'DELETE') {
      backend.records = backend.records.filter((record) => record !== found)
      return route.fulfill({ status: 204, headers })
    }
    if (request.method() === 'GET') {
      return route.fulfill({ json: found ?? pageOf(backend.records, url.searchParams), headers })
    }

    const { date, version, [group]: numbers } = request.postDataJSON()
    if (backend.records.some((record) => record.date === date && record !== found)) {
      return refuse(route, 422, { code: `${code}.dateTaken`, args: { date } })
    }
    if (found && found.version !== version) {
      return refuse(route, 409, { code: 'conflict.version' })
    }
    const saved = calculate(
      found?.id ?? 1000 + backend.records.length,
      date,
      numbers,
      found ? found.version + 1 : 0,
    )
    backend.records = [...backend.records.filter((record) => record !== found), saved]
    return route.fulfill({ json: saved, headers })
  })
  return backend
}
