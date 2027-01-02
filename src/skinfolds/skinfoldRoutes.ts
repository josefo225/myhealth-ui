import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { loadRecord, saveRecord } from '../body/recordRoutes.ts'
import { loadCards, loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { requireProfile } from '../profile/loadProfile.ts'
import { loadMethods } from './loadMethods.ts'
import type { Session } from './types.ts'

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

export async function sessionLoader(args: LoaderFunctionArgs) {
  const [session, forForm] = await Promise.all([
    loadRecord<Session>(PATH, args),
    loadForForm(args.request.signal),
  ])
  return { session, ...forForm }
}

export const sessionAction = (args: ActionFunctionArgs) => saveRecord(PATH, 'folds', args)
