import { redirect } from 'react-router'
import { api } from '../api/api.ts'
import { ApiError } from '../api/ApiError.ts'
import type { Profile } from './types.ts'

/** The user's profile; null when it isn't created yet, which is normal after the first login. */
export async function loadProfile(signal: AbortSignal): Promise<Profile | null> {
  try {
    return await api.get<Profile>('/profile', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.code === 'profile.notFound') {
      return null
    }
    throw error
  }
}

/** For the loader of every page that needs a profile: without one, opens the form that creates it. */
export async function requireProfile(signal: AbortSignal): Promise<Profile> {
  const profile = await loadProfile(signal)
  if (!profile) {
    throw redirect('/more/profile')
  }
  return profile
}
