import { replace } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { monthsBefore, today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'

/** The most elements the API gives at once. */
const MAX_PAGE_SIZE = 100

/**
 * What a page with a chart and a list needs, from a path of the API that gives the newest first: the list, a page
 * at a time, and the points of the chart: the last 3 months, or a year with `?range=year`.
 */
export async function loadHistory<Item extends { date: string }>(
  request: Request,
  path: string,
  filter: Record<string, string> = {},
) {
  const { pathname, searchParams: params } = new URL(request.url)
  const { signal } = request
  const now = today()
  const from = monthsBefore(now, params.get('range') === 'year' ? 12 : 3)

  /** Every element of the chart: a year of daily ones needs four pages. */
  async function loadPoints(): Promise<Item[]> {
    const load = (page: number) =>
      api.get<Page<Item>>(path, { query: { ...filter, from, page, size: MAX_PAGE_SIZE }, signal })
    const first = await load(0)
    const others = Array.from({ length: Math.max(first.page.totalPages - 1, 0) }, (_, index) =>
      load(index + 1),
    )
    return [first, ...(await Promise.all(others))].flatMap((page) => page.content)
  }

  const [list, points] = await Promise.all([
    api.get<Page<Item>>(path, { query: { ...filter, page: params.get('page') }, signal }),
    loadPoints(),
  ])
  if (list.content.length === 0 && list.page.totalPages > 0) {
    // The page doesn't exist any more, for example after deleting its only element.
    const last = list.page.totalPages - 1
    throw replace(pathname + withParams(params, { page: last === 0 ? null : String(last) }))
  }
  // Oldest first, as the chart draws them. A trip can leave one on the day after today.
  const chart = points.toReversed()
  const newest = chart.at(-1)?.date ?? now
  return { list, chart, from, to: newest > now ? newest : now }
}
