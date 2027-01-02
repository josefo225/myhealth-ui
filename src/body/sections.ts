import { withParams } from '../components/listSearch.ts'
import { historyPath, MEASURES } from '../machines/measures.ts'

/**
 * A weight and its machine's result are one record, which opens from two lists: the address says from which one
 * the user comes, and where to go back.
 */
export function sectionOf(pathname: string) {
  return pathname.startsWith('/body/machines')
    ? ({ name: 'machines', list: '/body/machines', items: '/body/machines' } as const)
    : ({ name: 'weights', list: '/body', items: '/body/weights' } as const)
}

/**
 * The page to go back to from a record, with its query. A result can also open from the history of one value, which
 * `from` says in that query.
 */
export function wayBack(pathname: string, listSearch: string, changes: Record<string, string | null> = {}) {
  const { name, list } = sectionOf(pathname)
  const params = new URLSearchParams(listSearch)
  const measure = name === 'machines' ? MEASURES.find(({ key }) => key === params.get('from')) : undefined
  return {
    to: (measure ? historyPath(measure) : list) + withParams(params, { ...changes, from: null }),
    label: measure ? 'machine.back.history' : name === 'machines' ? 'machine.back' : 'weight.back',
  } as const
}
