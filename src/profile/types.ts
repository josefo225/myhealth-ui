import type { Machine } from '../machines/types.ts'
import type { SkinfoldMethod } from '../skinfolds/types.ts'

export type Sex = 'MALE' | 'FEMALE'

export type ActivityLevel = 'MOSTLY_SITTING' | 'LIGHT_MOVEMENT' | 'ON_YOUR_FEET' | 'PHYSICAL_WORK'

export type Profile = {
  heightCm: number
  birthDate: string
  sex: Sex
  activityLevel: ActivityLevel
  /** The ones the user has; none is fine. */
  machines: Machine[]
  /** The ones the user measures with; none is fine. */
  skinfoldMethods: SkinfoldMethod[]
  // Not asked yet: it arrives with its own page.
  tapeMeasures: boolean
  version: number
}
