import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { toNumber } from '../components/toNumber.ts'
import { loadProfile } from './loadProfile.ts'
import type { Profile } from './types.ts'

/** What a new profile has in the fields the form doesn't ask yet: the API requires them. */
const NOT_ASKED = { machines: [], skinfoldMethods: [], tapeMeasures: false }

export function profileLoader({ request }: LoaderFunctionArgs) {
  return loadProfile(request.signal)
}

/** Creates the profile, or changes the one the form loaded (its hidden field `loaded`). */
export async function profileAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const loaded: Profile | null = JSON.parse(String(form.get('loaded')))
  const typed = {
    heightCm: toNumber(form.get('heightCm')),
    birthDate: form.get('birthDate') || null,
    sex: form.get('sex'),
    activityLevel: form.get('activityLevel'),
  }
  if (loaded) {
    // Everything the form doesn't ask goes back as it came, with the version.
    return runAction(() => api.put<Profile>('/profile', { ...loaded, ...typed }))
  }
  const result = await runAction(() => api.post<Profile>('/profile', { ...NOT_ASKED, ...typed }))
  return result.status === 'saved' ? replace('/body?done=profile') : result
}
