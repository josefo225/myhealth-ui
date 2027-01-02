import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Page } from '../api/types.ts'
import { sectionOf, wayBack } from '../body/sections.ts'
import { loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { toNumber } from '../components/toNumber.ts'
import { isGoalNext } from '../goals/loadGoal.ts'
import { loadUserMachines } from '../machines/loadMachines.ts'
import { COMPOSITION_FIELDS } from '../machines/types.ts'
import type { Weight } from './types.ts'

/** The list, and the weights of the chart. */
export function weightsLoader({ request }: LoaderFunctionArgs) {
  return loadHistory<Weight>(request, { path: '/weights', start: 'months' })
}

export async function newWeightLoader({ request }: LoaderFunctionArgs) {
  return { today: today(), weight: null, ...(await loadUserMachines(request.signal)) }
}

/** A weight by its id, or the one of a day: /body/weights/on/2026-01-05. The API's error for a taken day has no id. */
export async function weightLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [weight, machines] = await Promise.all([
    params.date ? findByDate(params.date, signal) : api.get<Weight>(`/weights/${params.id}`, { signal }),
    loadUserMachines(signal),
  ])
  if (!weight) {
    throw replace(sectionOf(new URL(request.url).pathname).list)
  }
  return { today: today(), weight, ...machines }
}

async function findByDate(date: string, signal: AbortSignal): Promise<Weight | undefined> {
  const { content } = await api.get<Page<Weight>>('/weights', { query: { from: date, to: date }, signal })
  return content[0]
}

/**
 * Creates a weight, or changes the one the form loaded (its hidden field `loaded`), both with the machine's values
 * that the form shows; removes only these (PUT), or deletes the whole weight. Then it goes back to where the
 * user came from, or to the machine's result.
 */
export async function weightAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const { pathname } = new URL(request.url)
  const listSearch = String(form.get('listSearch') ?? '')
  const loaded: Weight | null = JSON.parse(String(form.get('loaded')))

  if (loaded && request.method === 'DELETE') {
    const result = await runAction(() => api.delete(`/weights/${loaded.id}`))
    return result.status === 'saved' ? replace(wayBack(pathname, listSearch, { done: 'deleted' }).to) : result
  }
  if (loaded && request.method === 'PUT') {
    const { id, date, kilos, version } = loaded
    const body = { date, kilos, composition: null, version }
    const result = await runAction(() => api.put<Weight>(`/weights/${id}`, body))
    return result.status === 'saved' ? replace(wayBack(pathname, listSearch, { done: 'removed' }).to) : result
  }

  const typed = {
    date: form.get('date') || null,
    kilos: toNumber(form.get('kilos')),
    composition: readComposition(form),
  }
  const result = await runAction(() =>
    loaded
      ? api.put<Weight>(`/weights/${loaded.id}`, { ...typed, version: loaded.version })
      : api.post<Weight>('/weights', typed),
  )
  if (result.status === 'error') {
    return result
  }
  if (!loaded && (await isGoalNext())) {
    return replace('/more/goal?done=weight')
  }
  // A new weight is usually on the first page.
  const changes = { done: 'saved', ...(!loaded && { page: null }) }
  return replace(
    sectionOf(pathname).name === 'machines'
      ? `/body/machines/${result.data.id}${withParams(new URLSearchParams(listSearch), changes)}`
      : wayBack(pathname, listSearch, changes).to,
  )
}

/** The machine's values in the form; null without them. The ones that aren't sent are removed by the API. */
function readComposition(form: FormData) {
  const machine = form.get('machine')
  return machine
    ? {
        machine,
        ...Object.fromEntries(
          COMPOSITION_FIELDS.filter((field) => form.has(`composition.${field}`)).map((field) => [
            field,
            toNumber(form.get(`composition.${field}`)),
          ]),
        ),
      }
    : null
}
