import { api } from '../api/api.ts'
import { ApiError } from '../api/ApiError.ts'
import type { Page } from '../api/types.ts'
import type { Weight } from '../weights/types.ts'
import type { CurrentGoal } from './types.ts'

/** The user's current goal; null without one, which is normal for a new user. */
export async function loadCurrentGoal(signal?: AbortSignal): Promise<CurrentGoal | null> {
  try {
    return await api.get<CurrentGoal>('/goals/current', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.code === 'goal.notFound') {
      return null
    }
    throw error
  }
}

export async function countWeights(signal?: AbortSignal): Promise<number> {
  const { page } = await api.get<Page<Weight>>('/weights', { query: { size: 1 }, signal })
  return page.totalElements
}

/**
 * Whether the weight just saved was the first one of a user without a goal: the next step is the goal. The
 * weight is already saved, so an error here only means that the app doesn't offer it.
 */
export async function isGoalNext(): Promise<boolean> {
  try {
    const [goal, weights] = await Promise.all([loadCurrentGoal(), countWeights()])
    return !goal && weights === 1
  } catch {
    return false
  }
}
