export type GoalType = 'LOSE' | 'MAINTAIN' | 'GAIN'

export type Goal = {
  id: number
  type: GoalType
  /** Null when the goal is to maintain. */
  gramsPerWeek: number | null
  targetKcal: number
  startDate: string
}

export type CurrentGoal = Goal & {
  /** The lowest calories for the user's sex. */
  minTargetKcal: number
  /** The target is below them, because the sex was corrected later. */
  belowLimit: boolean
}

export type Suggestion = {
  type: GoalType
  gramsPerWeek: number | null
  /** Resting and daily movement, without exercise. */
  burnedKcal: number
  targetKcal: number
  /** The lowest target the user can choose. */
  minTargetKcal: number
  /** A limit changed the target, so the speed is not the one that was asked. */
  limited: boolean
  /** Negative = lose, positive = gain. */
  expectedGramsPerWeek: number
  kilos: number
  weightDate: string
}
