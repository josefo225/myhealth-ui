import { jsonResponse } from './api.ts'

export const problem = (status: number, code: string, more: object = {}) =>
  jsonResponse(status, { code, requestId: 'req-1', ...more })

/** The backend's answer to a GET of a list with dates, or of one of its records. */
export function answerRecords(
  stored: { id: number; date: string }[],
  { pathname, searchParams: params }: URL,
  notFound: string,
): Response {
  const id = /\/(\d+)$/.exec(pathname)?.[1]
  if (id) {
    const found = stored.find((one) => String(one.id) === id)
    return found ? jsonResponse(200, found) : problem(404, notFound)
  }
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? '9999-12-31']
  const [size, number] = [Number(params.get('size') ?? 20), Number(params.get('page') ?? 0)]
  const all = stored
    .filter(({ date }) => date >= from && date <= to)
    .toSorted((a, b) => b.date.localeCompare(a.date))
  return jsonResponse(200, {
    content: all.slice(number * size, (number + 1) * size),
    page: { size, number, totalElements: all.length, totalPages: Math.ceil(all.length / size) },
  })
}
