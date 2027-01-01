/** What the user must add before choosing a goal, by the API's code. */
export const MISSING = {
  'goal.profileMissing': { to: '/more/profile', label: 'goal.addProfile' },
  'goal.weightMissing': { to: '/body/weights/new', label: 'goal.addWeight' },
} as const

export type MissingCode = keyof typeof MISSING

export function isMissingCode(code: string): code is MissingCode {
  return Object.hasOwn(MISSING, code)
}
