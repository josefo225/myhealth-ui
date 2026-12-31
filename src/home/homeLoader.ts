import type { LoaderFunctionArgs } from 'react-router'
import { requireProfile } from '../profile/loadProfile.ts'

export function homeLoader({ request }: LoaderFunctionArgs) {
  return requireProfile(request.signal)
}
