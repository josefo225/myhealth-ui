import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Page } from '../api/types.ts'
import { monthsBefore, today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { toNumber } from '../components/toNumber.ts'
import { isGoalNext } from '../goals/loadGoal.ts'
import { requireProfile } from '../profile/loadProfile.ts'
import type { Weight } from './types.ts'

/** The most weights the API gives at once. */
const MAX_PAGE_SIZE = 100

/** The list, a page at a time, and the weights of the chart: the last 3 months, or a year with `?range=year`. */
export async function weightsLoader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams
  const { signal } = request
  const now = today()
  const from = monthsBefore(now, params.get('range') === 'year' ? 12 : 3)

  const [list, points] = await Promise.all([
    api.get<Page<Weight>>('/weights', { query: { page: params.get('page') }, signal }),
    loadSince(from, signal),
    requireProfile(signal),
  ])
  if (list.content.length === 0 && list.page.totalPages > 0) {
    // The page doesn't exist any more, for example after deleting its only weight.
    const last = list.page.totalPages - 1
    throw replace(`/body${withParams(params, { page: last === 0 ? null : String(last) })}`)
  }
  // Oldest first, as the chart draws them. A trip can leave a weight on the day after today.
  const chart = points.toReversed()
  const newest = chart.at(-1)?.date ?? now
  return { list, chart, from, to: newest > now ? newest : now }
}

/** Every weight from that day: a year of daily weights needs four pages. */
async function loadSince(from: string, signal: AbortSignal): Promise<Weight[]> {
  const load = (page: number) =>
    api.get<Page<Weight>>('/weights', { query: { from, page, size: MAX_PAGE_SIZE }, signal })
  const first = await load(0)
  const others = Array.from({ length: Math.max(first.page.totalPages - 1, 0) }, (_, index) => load(index + 1))
  return [first, ...(await Promise.all(others))].flatMap((page) => page.content)
}

/** For a new weight there is nothing to load but the day. */
export function newWeightLoader() {
  return { today: today(), weight: null }
}

export async function weightLoader({ params, request }: LoaderFunctionArgs) {
  const weight = await api.get<Weight>(`/weights/${params.id}`, { signal: request.signal })
  return { today: today(), weight }
}

/** /body/weights/on/2026-01-05: opens the weight of that day. The API's error for a taken day has no id. */
export async function weightOfDayLoader({ params, request }: LoaderFunctionArgs) {
  const { date } = params
  const query = { from: date, to: date }
  const { content } = await api.get<Page<Weight>>('/weights', { query, signal: request.signal })
  return replace(content.length > 0 ? `/body/weights/${content[0].id}` : '/body')
}

/** Creates a weight, changes the one the form loaded (its hidden field `loaded`), or deletes it. */
export async function weightAction({ params, request }: ActionFunctionArgs) {
  const form = await request.formData()
  const list = new URLSearchParams(String(form.get('listSearch') ?? ''))

  if (request.method === 'DELETE') {
    const result = await runAction(() => api.delete(`/weights/${params.id}`))
    return result.status === 'saved' ? replace(`/body${withParams(list, { done: 'deleted' })}`) : result
  }

  const loaded: Weight | null = JSON.parse(String(form.get('loaded')))
  const typed = { date: form.get('date') || null, kilos: toNumber(form.get('kilos')) }
  if (loaded) {
    // Without `composition`, the API would remove the machine's values.
    const body = { ...typed, composition: loaded.composition, version: loaded.version }
    const result = await runAction(() => api.put<Weight>(`/weights/${loaded.id}`, body))
    return result.status === 'saved' ? replace(`/body${withParams(list, { done: 'saved' })}`) : result
  }
  const result = await runAction(() => api.post<Weight>('/weights', typed))
  if (result.status === 'error') {
    return result
  }
  if (await isGoalNext()) {
    return replace('/more/goal?done=weight')
  }
  // A new weight is usually on the first page.
  return replace(`/body${withParams(list, { done: 'saved', page: null })}`)
}
