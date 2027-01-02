import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { loadRecord, saveRecord } from '../body/recordRoutes.ts'
import { loadCards, loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import { withParams } from '../components/listSearch.ts'
import { requireProfile } from '../profile/loadProfile.ts'
import type { TapeRecord } from './types.ts'

const PATH = '/tape-measures'

/** Whether the user can add a record, and the day of a new one. */
async function loadForForm(signal: AbortSignal) {
  const { tapeMeasures } = await requireProfile(signal)
  return { canAdd: tapeMeasures, today: today() }
}

/** The records for the cards, and what the form needs, which takes the place of an empty page. */
export async function tapesLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const { searchParams } = new URL(request.url)
  const [cards, forForm] = await Promise.all([
    loadCards<TapeRecord>({ path: PATH, signal }, searchParams),
    loadForForm(signal),
  ])
  return { ...cards, ...forForm }
}

/** The history of one measure: the chart of the chosen time, and every record, a page at a time. */
export async function tapeHistoryLoader({ request }: LoaderFunctionArgs) {
  const history = await loadHistory<TapeRecord>(request, { path: PATH, start: 'year' })
  if (history.list.page.totalElements === 0) {
    // For example after deleting the only record: the page of the tape measures has the form.
    throw replace(`/body/tape-measures${withParams(new URL(request.url).searchParams, { page: null })}`)
  }
  return history
}

export async function newTapeLoader({ request }: LoaderFunctionArgs) {
  return { record: null, ...(await loadForForm(request.signal)) }
}

export async function tapeLoader(args: LoaderFunctionArgs) {
  const [record, forForm] = await Promise.all([
    loadRecord<TapeRecord>(PATH, args),
    loadForForm(args.request.signal),
  ])
  return { record, ...forForm }
}

export const tapeAction = (args: ActionFunctionArgs) => saveRecord(PATH, 'measures', args)
