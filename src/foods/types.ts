/** Grams or milliliters. */
export type FoodUnit = 'G' | 'ML'

export const NUTRIENTS = ['kcal', 'proteinGrams', 'carbsGrams', 'fatGrams'] as const

export type Nutrient = (typeof NUTRIENTS)[number]

/** An amount with a name, in the food's unit: "1 slice" is 30 g. */
export type Portion = { name: string; amount: number }

export type Food = {
  id: number
  name: string
  unit: FoodUnit
  /** What the label's values are for: "per 30 g". */
  amount: number
  nutrients: Record<Nutrient, number>
  /** Calculated by the backend. */
  per100: Record<Nutrient, number>
  portions: Portion[]
  /** Null in the user's own foods. */
  usda: { fdcId: number; name: string } | null
  /** False when it is hidden. */
  active: boolean
  version: number
}
