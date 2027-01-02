import { replace, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { loadHistory, loadSince, MAX_PAGE_SIZE, startOf, toChart } from '../charts/loadHistory.ts'
import { readRange } from '../charts/range.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import type { Weight } from '../weights/types.ts'
import { loadUserMachines } from './loadMachines.ts'
import type { Composition } from './types.ts'

/** A weight with its machine's result. */
export type Result = Weight & { composition: Composition }

/** The weights that have one. */
const RESULTS = { path: '/weights', filter: { onlyWithComposition: 'true' } }

/**
 * The results for the cards. It always loads a year, so a value keeps its card when the chosen time is shorter, and the
 * newest ones, for who stopped longer ago.
 */
export async function machinesLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const { searchParams: params } = new URL(request.url)
  const [newest, year, machines] = await Promise.all([
    api.get<Page<Result>>(RESULTS.path, { query: { ...RESULTS.filter, size: MAX_PAGE_SIZE }, signal }),
    loadSince<Result>({ ...RESULTS, signal }, startOf('year')),
    // For the form, which takes the place of an empty page.
    loadUserMachines(signal),
  ])
  const results = year.length > newest.content.length ? year : newest.content
  return { results, ...toChart(year, startOf(readRange(params, 'year'))), ...machines, today: today() }
}

/** The history of one value: the chart of the chosen time, and every result, a page at a time. */
export async function historyLoader({ request }: LoaderFunctionArgs) {
  const history = await loadHistory<Result>(request, { ...RESULTS, start: 'year' })
  if (history.list.page.totalElements === 0) {
    // For example after removing the only result: the page of the machines has the form.
    throw replace(`/body/machines${withParams(new URL(request.url).searchParams, { page: null })}`)
  }
  return history
}

export async function resultLoader({ params, request }: LoaderFunctionArgs) {
  const weight = await api.get<Weight>(`/weights/${params.id}`, { signal: request.signal })
  const { composition } = weight
  if (!composition) {
    // Removed somewhere else.
    throw replace('/body/machines')
  }
  return { weight, composition }
}
