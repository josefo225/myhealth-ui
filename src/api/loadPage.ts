import { replace } from 'react-router'
import { withParams } from '../components/listSearch.ts'
import { api, type Query } from './api.ts'
import type { Page } from './types.ts'

/** The page of a list that the address says (`?page=`). One that doesn't exist opens the last one. */
export async function loadPage<Item>(request: Request, path: string, query?: Query): Promise<Page<Item>> {
  const { pathname, searchParams: params } = new URL(request.url)
  const list = await api.get<Page<Item>>(path, {
    query: { ...query, page: params.get('page') },
    signal: request.signal,
  })
  if (list.content.length === 0 && list.page.totalPages > 0) {
    // For example after deleting its only element.
    const last = list.page.totalPages - 1
    throw replace(pathname + withParams(params, { page: last === 0 ? null : String(last) }))
  }
  return list
}
