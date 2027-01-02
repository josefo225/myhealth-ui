import { replace } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { monthsBefore, today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { readRange, type Range } from './range.ts'

/** The most elements the API gives at once. */
export const MAX_PAGE_SIZE = 100

/** From a path of the API that gives the newest first. */
type Source = { path: string; filter?: Record<string, string>; signal: AbortSignal }

/** Every element since a day, the newest first: a year of daily ones needs four pages. */
export async function loadSince<Item>({ path, filter, signal }: Source, from: string): Promise<Item[]> {
  const load = (page: number) =>
    api.get<Page<Item>>(path, { query: { ...filter, from, page, size: MAX_PAGE_SIZE }, signal })
  const first = await load(0)
  const others = Array.from({ length: Math.max(first.page.totalPages - 1, 0) }, (_, index) => load(index + 1))
  return [first, ...(await Promise.all(others))].flatMap((page) => page.content)
}

/** The first day of a range. */
export function startOf(range: Range): string {
  return monthsBefore(today(), range === 'year' ? 12 : 3)
}

/** What a chart draws: the elements since a day, oldest first, and its two ends. */
export function toChart<Item extends { date: string }>(newestFirst: Item[], from: string) {
  const chart = newestFirst.filter(({ date }) => date >= from).toReversed()
  // A trip can leave one on the day after today.
  const now = today()
  const newest = chart.at(-1)?.date ?? now
  return { chart, from, to: newest > now ? newest : now }
}

/**
 * What a page of cards needs: the records, the newest first, and the ones of the chosen time. It always loads a year, so
 * a value keeps its card when that time is shorter, and the newest ones, for who stopped longer ago.
 */
export async function loadCards<Item extends { date: string }>(
  { path, filter, signal }: Source,
  params: URLSearchParams,
) {
  const [newest, year] = await Promise.all([
    api.get<Page<Item>>(path, { query: { ...filter, size: MAX_PAGE_SIZE }, signal }),
    loadSince<Item>({ path, filter, signal }, startOf('year')),
  ])
  const records = year.length > newest.content.length ? year : newest.content
  return { records, ...toChart(year, startOf(readRange(params, 'year'))) }
}

/** What a page with a chart and a list needs: the list, a page at a time, and the chart of the range. */
export async function loadHistory<Item extends { date: string }>(
  request: Request,
  { path, filter, start }: { path: string; filter?: Record<string, string>; start: Range },
) {
  const { pathname, searchParams: params } = new URL(request.url)
  const { signal } = request
  const from = startOf(readRange(params, start))

  const [list, points] = await Promise.all([
    api.get<Page<Item>>(path, { query: { ...filter, page: params.get('page') }, signal }),
    loadSince<Item>({ path, filter, signal }, from),
  ])
  if (list.content.length === 0 && list.page.totalPages > 0) {
    // The page doesn't exist any more, for example after deleting its only element.
    const last = list.page.totalPages - 1
    throw replace(pathname + withParams(params, { page: last === 0 ? null : String(last) }))
  }
  return { list, ...toChart(points, from) }
}
