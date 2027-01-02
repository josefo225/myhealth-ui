import { api } from '../api/api.ts'
import { requireProfile } from '../profile/loadProfile.ts'
import type { MachineInfo } from './types.ts'

export function loadMachines(signal: AbortSignal): Promise<MachineInfo[]> {
  return api.get<MachineInfo[]>('/machines', { signal })
}

/** Every machine with its fields, and the ones the user has: only these can get a new result. */
export async function loadUserMachines(signal: AbortSignal) {
  const [machines, profile] = await Promise.all([loadMachines(signal), requireProfile(signal)])
  return { machines, mine: profile.machines }
}
