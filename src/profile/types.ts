export type Sex = 'MALE' | 'FEMALE'

export type ActivityLevel = 'MOSTLY_SITTING' | 'LIGHT_MOVEMENT' | 'ON_YOUR_FEET' | 'PHYSICAL_WORK'

export type Profile = {
  heightCm: number
  birthDate: string
  sex: Sex
  activityLevel: ActivityLevel
  // Not asked yet: each one arrives with its own page.
  machines: string[]
  skinfoldMethods: string[]
  tapeMeasures: boolean
  version: number
}
