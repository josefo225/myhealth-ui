/** The time a chart shows: the last 3 months, or a year. */
export type Range = 'months' | 'year'

/** The one in `?range=`, or the one the page starts with. */
export function readRange(params: URLSearchParams, start: Range): Range {
  const range = params.get('range')
  return range === 'months' || range === 'year' ? range : start
}
