import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { requireProfile } from '../profile/loadProfile.ts'

/** Which tabs Body has, besides the weight: what the user uses, or has a history of. */
export async function bodyLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const profile = await requireProfile(signal)
  return { machines: profile.machines.length > 0 || (await hasResults(signal)) }
}

async function hasResults(signal: AbortSignal): Promise<boolean> {
  const query = { onlyWithComposition: true, size: 1 }
  const { page } = await api.get<Page<unknown>>('/weights', { query, signal })
  return page.totalElements > 0
}
