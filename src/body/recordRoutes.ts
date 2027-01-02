import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Page } from '../api/types.ts'
import { withParams } from '../components/listSearch.ts'
import { toNumber } from '../components/toNumber.ts'
import { sectionOf, wayBack } from './sections.ts'

/** A record of Body: at most one for each day. */
export type BodyRecord = { id: number; date: string; version: number }

/** A record by its id, or the one of a day: /body/weights/on/2026-01-05. The API's error for a taken day has no id. */
export async function loadRecord<Item>(path: string, { params, request }: LoaderFunctionArgs): Promise<Item> {
  const { signal } = request
  const { date, id } = params
  if (!date) {
    return api.get<Item>(`${path}/${id}`, { signal })
  }
  const { content } = await api.get<Page<Item>>(path, { query: { from: date, to: date }, signal })
  const found = content.at(0)
  if (!found) {
    throw replace(sectionOf(new URL(request.url).pathname).list)
  }
  return found
}

/**
 * The action of `RecordForm`: creates a record, changes the one the form loaded (its hidden field `loaded`), or
 * deletes it. After saving it opens the record, and after deleting it goes back to where the user came from.
 */
export async function saveRecord(path: string, group: string, { request }: ActionFunctionArgs) {
  const form = await request.formData()
  const { pathname } = new URL(request.url)
  const listSearch = String(form.get('listSearch') ?? '')
  const loaded: BodyRecord | null = JSON.parse(String(form.get('loaded')))

  if (loaded && request.method === 'DELETE') {
    const result = await runAction(() => api.delete(`${path}/${loaded.id}`))
    return result.status === 'saved' ? replace(wayBack(pathname, listSearch, { done: 'deleted' }).to) : result
  }

  // The form shows every saved value, so the ones it doesn't send had none.
  const names = [...form.keys()].filter((name) => name.startsWith(`${group}.`))
  const typed = {
    date: form.get('date') || null,
    [group]: Object.fromEntries(
      names.map((name) => [name.slice(group.length + 1), toNumber(form.get(name))]),
    ),
  }
  const result = await runAction(() =>
    loaded
      ? api.put<BodyRecord>(`${path}/${loaded.id}`, { ...typed, version: loaded.version })
      : api.post<BodyRecord>(path, typed),
  )
  // A new record is usually on the first page of the list.
  const changes = { done: 'saved', ...(!loaded && { page: null }) }
  return result.status === 'saved'
    ? replace(
        `${sectionOf(pathname).items}/${result.data.id}${withParams(new URLSearchParams(listSearch), changes)}`,
      )
    : result
}
