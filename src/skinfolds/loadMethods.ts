import { api } from '../api/api.ts'
import type { MethodInfo } from './types.ts'

/** Every method with its folds. */
export function loadMethods(signal: AbortSignal): Promise<MethodInfo[]> {
  return api.get<MethodInfo[]>('/skinfold-methods', { signal })
}
