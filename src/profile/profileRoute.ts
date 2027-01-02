import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { toNumber } from '../components/toNumber.ts'
import { loadMachines } from '../machines/loadMachines.ts'
import { loadMethods } from '../skinfolds/loadMethods.ts'
import { loadProfile } from './loadProfile.ts'
import type { Profile } from './types.ts'

/** What a new profile has in what the form doesn't ask yet: the API requires it. */
const NOT_ASKED = { tapeMeasures: false }

/** The profile, and the machines and the skinfold methods to choose from. */
export async function profileLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const [profile, machines, methods] = await Promise.all([
    loadProfile(signal),
    loadMachines(signal),
    loadMethods(signal),
  ])
  return { profile, machines: machines.map(({ machine }) => machine), methods }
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
    skinfoldMethods: form.getAll('skinfoldMethods'),
  }
  if (loaded) {
    // Everything the form doesn't ask goes back as it came, with the version.
    return runAction(() => api.put<Profile>('/profile', { ...loaded, ...typed }))
  }
  const result = await runAction(() => api.post<Profile>('/profile', { ...NOT_ASKED, ...typed }))
  return result.status === 'saved' ? replace('/body?done=profile') : result
}
