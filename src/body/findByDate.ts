import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'

/** The only record of a day. The API's error for a taken day has no id. */
export async function findByDate<Item>(path: string, date: string, signal: AbortSignal) {
  const { content } = await api.get<Page<Item>>(path, { query: { from: date, to: date }, signal })
  return content.at(0)
}
