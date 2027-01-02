import { withParams } from '../components/listSearch.ts'
import type { MessageKey } from '../i18n/t.ts'
import { MEASURES } from '../machines/measures.ts'
import { SKINFOLD_METHODS } from '../skinfolds/types.ts'
import { TAPE_MEASURES } from '../tape/measures.ts'

type Section = {
  name: 'weights' | 'machines' | 'skinfolds' | 'tapeMeasures'
  /** Where its tab is. */
  list: string
  /** Before the id of a record. */
  items: string
  back: MessageKey
  notFound: MessageKey
  /** The ones with their own history, at the end of its address. */
  histories: string[]
}

const WEIGHTS: Section = {
  name: 'weights',
  list: '/body',
  items: '/body/weights',
  back: 'weight.back',
  notFound: 'weight.notFound',
  histories: [],
}

const OTHERS: Section[] = [
  {
    name: 'machines',
    list: '/body/machines',
    items: '/body/machines',
    back: 'machine.back',
    notFound: 'weight.notFound',
    histories: MEASURES.map(({ key }) => key),
  },
  {
    name: 'skinfolds',
    list: '/body/skinfolds',
    items: '/body/skinfolds',
    back: 'skinfold.back',
    notFound: 'skinfold.notFound',
    histories: [...SKINFOLD_METHODS],
  },
  {
    name: 'tapeMeasures',
    list: '/body/tape-measures',
    items: '/body/tape-measures',
    back: 'tape.back',
    notFound: 'tape.notFound',
    histories: TAPE_MEASURES.map(({ key }) => key),
  },
]

/**
 * The tab a page belongs to. A weight and its machine's result are one record, which opens from two of them: the
 * address says from which one the user comes, and where to go back.
 */
export function sectionOf(pathname: string): Section {
  return OTHERS.find(({ list }) => pathname.startsWith(list)) ?? WEIGHTS
}

/**
 * The page to go back to from a record, with its query. A record can also open from a history, which `from` says in
 * that query.
 */
export function wayBack(
  pathname: string,
  listSearch: string,
  changes: Record<string, string | null> = {},
): { to: string; label: MessageKey } {
  const { list, back, histories } = sectionOf(pathname)
  const params = new URLSearchParams(listSearch)
  const key = histories.find((one) => one === params.get('from'))
  return {
    to: (key ? `${list}/history/${key}` : list) + withParams(params, { ...changes, from: null }),
    label: key ? 'machine.back.history' : back,
  }
}
