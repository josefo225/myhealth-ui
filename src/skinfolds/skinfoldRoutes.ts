import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { findByDate } from '../body/findByDate.ts'
import { wayBack } from '../body/sections.ts'
import { loadCards, loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { toNumber } from '../components/toNumber.ts'
import { requireProfile } from '../profile/loadProfile.ts'
import { loadMethods } from './loadMethods.ts'
import { FOLDS, type Session } from './types.ts'

const PATH = '/skinfolds'

/** What the form needs: the methods with their folds, the user's ones, and the sex, which decides the folds. */
async function loadForForm(signal: AbortSignal) {
  const [methods, profile] = await Promise.all([loadMethods(signal), requireProfile(signal)])
  return { methods, mine: profile.skinfoldMethods, sex: profile.sex, today: today() }
}

/** The sessions for the cards, and what the form needs, which takes the place of an empty page. */
export async function skinfoldsLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const { searchParams } = new URL(request.url)
  const [cards, forForm] = await Promise.all([
    loadCards<Session>({ path: PATH, signal }, searchParams),
    loadForForm(signal),
  ])
  return { ...cards, ...forForm }
}

/** The history of one method: the chart of the chosen time, and every session, a page at a time. */
export async function skinfoldHistoryLoader({ request }: LoaderFunctionArgs) {
  const history = await loadHistory<Session>(request, { path: PATH, start: 'year' })
  if (history.list.page.totalElements === 0) {
    // For example after deleting the only session: the page of the skinfolds has the form.
    throw replace(`/body/skinfolds${withParams(new URL(request.url).searchParams, { page: null })}`)
  }
  return history
}

export async function newSessionLoader({ request }: LoaderFunctionArgs) {
  return { session: null, ...(await loadForForm(request.signal)) }
}

/** A session by its id, or the one of a day: /body/skinfolds/on/2026-01-05. */
export async function sessionLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [session, forForm] = await Promise.all([
    params.date
      ? findByDate<Session>(PATH, params.date, signal)
      : api.get<Session>(`${PATH}/${params.id}`, { signal }),
    loadForForm(signal),
  ])
  if (!session) {
    throw replace('/body/skinfolds')
  }
  return { session, ...forForm }
}

/**
 * Creates a session, changes the one the form loaded (its hidden field `loaded`), or deletes it. After saving it opens
 * the results, and after deleting it goes back to where the user came from.
 */
export async function sessionAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const listSearch = String(form.get('listSearch') ?? '')
  const loaded: Session | null = JSON.parse(String(form.get('loaded')))

  if (loaded && request.method === 'DELETE') {
    const result = await runAction(() => api.delete(`${PATH}/${loaded.id}`))
    return result.status === 'saved'
      ? replace(wayBack(new URL(request.url).pathname, listSearch, { done: 'deleted' }).to)
      : result
  }

  // The form shows every saved fold, so the ones it doesn't send had no value.
  const sent = FOLDS.filter((fold) => form.has(`folds.${fold}`))
  const typed = {
    date: form.get('date') || null,
    folds: Object.fromEntries(sent.map((fold) => [fold, toNumber(form.get(`folds.${fold}`))])),
  }
  const result = await runAction(() =>
    loaded
      ? api.put<Session>(`${PATH}/${loaded.id}`, { ...typed, version: loaded.version })
      : api.post<Session>(PATH, typed),
  )
  // A new session is usually on the first page of the list.
  const changes = { done: 'saved', ...(!loaded && { page: null }) }
  return result.status === 'saved'
    ? replace(`/body/skinfolds/${result.data.id}${withParams(new URLSearchParams(listSearch), changes)}`)
    : result
}
