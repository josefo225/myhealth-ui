/** The methods that have a name in the app, in the order of the API. */
export const SKINFOLD_METHODS = ['JACKSON_POLLOCK_3', 'JACKSON_POLLOCK_7'] as const

/** Every fold, in the order of the form. Which ones a method needs comes from `GET /skinfold-methods`. */
export const FOLDS = [
  'chestMm',
  'axillaMm',
  'tricepsMm',
  'subscapularMm',
  'abdomenMm',
  'suprailiacMm',
  'thighMm',
] as const

export type SkinfoldMethod = (typeof SKINFOLD_METHODS)[number]
export type Fold = (typeof FOLDS)[number]

/** An element of `GET /skinfold-methods`. */
export type MethodInfo = { method: SkinfoldMethod; maleFolds: Fold[]; femaleFolds: Fold[] }

/** What a method says of a session. */
export type SkinfoldResult = {
  method: SkinfoldMethod
  /** Null, like the others, when `outsideFormula`. */
  fatPercent: number | null
  leanPercent: number | null
  /** Null also without a weight up to that day. */
  fatKilos: number | null
  leanKilos: number | null
  /** The studies had nobody of the user's age. */
  outsideStudyAge: boolean
  /** The folds are too thick or too thin for the formula. */
  outsideFormula: boolean
}

export type Session = {
  id: number
  date: string
  folds: Record<Fold, number | null>
  /** Only the methods with all their folds, also one that isn't in the profile. */
  results: SkinfoldResult[]
  /** The last weight up to that day. */
  weightKilos: number | null
  weightDate: string | null
  version: number
}
