import type { LoaderFunctionArgs } from 'react-router'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { requireProfile } from '../profile/loadProfile.ts'

/** Which tabs Body has, besides the weight: what the user uses, or has a history of. */
export async function bodyLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const profile = await requireProfile(signal)
  const [machines, skinfolds, tapeMeasures] = await Promise.all([
    profile.machines.length > 0 || hasAny('/weights', signal, { onlyWithComposition: true }),
    profile.skinfoldMethods.length > 0 || hasAny('/skinfolds', signal),
    profile.tapeMeasures || hasAny('/tape-measures', signal),
  ])
  return { machines, skinfolds, tapeMeasures }
}

async function hasAny(path: string, signal: AbortSignal, filter: Query = {}): Promise<boolean> {
  const { page } = await api.get<Page<unknown>>(path, { query: { ...filter, size: 1 }, signal })
  return page.totalElements > 0
}
