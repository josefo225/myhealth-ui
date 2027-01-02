/** Every measure, in the order of the form. */
export const TAPE_FIELDS = [
  'waistCm',
  'hipsCm',
  'neckCm',
  'shouldersCm',
  'chestCm',
  'leftArmCm',
  'rightArmCm',
  'leftForearmCm',
  'rightForearmCm',
  'leftThighCm',
  'rightThighCm',
  'leftCalfCm',
  'rightCalfCm',
] as const

export type TapeField = (typeof TAPE_FIELDS)[number]

/** What the tape measured on a day. */
export type TapeRecord = {
  id: number
  date: string
  measures: Record<TapeField, number | null>
  /** Null without the waist or the hips. Only a number: the app never says what it means. */
  waistHipRatio: number | null
  version: number
}
