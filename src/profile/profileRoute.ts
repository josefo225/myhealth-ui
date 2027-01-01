import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { toNumber } from '../components/toNumber.ts'
import { loadMachines } from '../machines/loadMachines.ts'
import { loadProfile } from './loadProfile.ts'
import type { Profile } from './types.ts'

/** What a new profile has in the fields the form doesn't ask yet: the API requires them. */
const NOT_ASKED = { skinfoldMethods: [], tapeMeasures: false }

/** The profile, and the machines to choose from. */
export async function profileLoader({ request }: LoaderFunctionArgs) {
  const [profile, machines] = await Promise.all([loadProfile(request.signal), loadMachines(request.signal)])
  return { profile, machines: machines.map(({ machine }) => machine) }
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
    machines: form.getAll('machines'),
  }
  if (loaded) {
    // Everything the form doesn't ask goes back as it came, with the version.
    return runAction(() => api.put<Profile>('/profile', { ...loaded, ...typed }))
  }
  const result = await runAction(() => api.post<Profile>('/profile', { ...NOT_ASKED, ...typed }))
  return result.status === 'saved' ? replace('/body?done=profile') : result
}
