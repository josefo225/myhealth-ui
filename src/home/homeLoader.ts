import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { ApiError } from '../api/ApiError.ts'

/** Whether the user already has a profile. Not having one is normal after the first login. */
export async function homeLoader({ request }: LoaderFunctionArgs): Promise<{ hasProfile: boolean }> {
  try {
    await api.get('/profile', { signal: request.signal })
    return { hasProfile: true }
  } catch (error) {
    if (error instanceof ApiError && error.code === 'profile.notFound') {
      return { hasProfile: false }
    }
    throw error
  }
}
