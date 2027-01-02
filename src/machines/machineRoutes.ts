import { replace, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { loadCards, loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import type { Weight } from '../weights/types.ts'
import { loadUserMachines } from './loadMachines.ts'
import type { Composition } from './types.ts'

/** A weight with its machine's result. */
export type Result = Weight & { composition: Composition }

/** The weights that have one. */
const RESULTS = { path: '/weights', filter: { onlyWithComposition: 'true' } }

/** The results for the cards, and what the form needs, which takes the place of an empty page. */
export async function machinesLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const { searchParams } = new URL(request.url)
  const [cards, machines] = await Promise.all([
    loadCards<Result>({ ...RESULTS, signal }, searchParams),
    loadUserMachines(signal),
  ])
  return { ...cards, ...machines, today: today() }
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
