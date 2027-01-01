import { replace, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { loadHistory } from '../charts/loadHistory.ts'
import { today } from '../components/days.ts'
import type { Weight } from '../weights/types.ts'
import { loadUserMachines } from './loadMachines.ts'

/** The history of the machines' results: the weights that have one. */
export async function machinesLoader({ request }: LoaderFunctionArgs) {
  const [history, machines] = await Promise.all([
    loadHistory<Weight>(request, '/weights', { onlyWithComposition: 'true' }),
    // For the form, which takes the place of an empty list.
    loadUserMachines(request.signal),
  ])
  return { ...history, ...machines, today: today() }
}

export async function resultLoader({ params, request }: LoaderFunctionArgs) {
  const weight = await api.get<Weight>(`/weights/${params.id}`, { signal: request.signal })
  const { composition } = weight
  if (!composition) {
    // Removed somewhere else.
    throw replace('/body/machines')
  }
  return { weight, composition }
}
