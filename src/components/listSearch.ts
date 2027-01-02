/** The query of a list with some parameters changed (null removes one), or '' when nothing is left. */
export function withParams(params: URLSearchParams, changes: Record<string, string | null>): string {
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) {
      next.delete(name)
    } else {
      next.set(name, value)
    }
  }
  const search = next.toString()
  return search ? `?${search}` : ''
}

/**
 * What a list puts in the `state` of its links: its own query, for the way back, with some parameters changed. Not
 * the message it shows.
 */
export function listState(params: URLSearchParams, changes: Record<string, string | null> = {}) {
  return { listSearch: withParams(params, { ...changes, done: null }) }
}

/**
 * The query of the list a page was opened from; '' when it was opened directly. After saving, the page has it in
 * its own address, because a redirect has no `state`.
 */
export function listSearchFrom({ state, search }: { state: unknown; search: string }): string {
  return typeof state === 'object' &&
    state !== null &&
    'listSearch' in state &&
    typeof state.listSearch === 'string'
    ? state.listSearch
    : withParams(new URLSearchParams(search), { done: null })
}
