export type Machine = 'INBODY' | 'SMARTBODY' | 'OTHER'

/** The parts of the body that a machine measures apart. */
export const PARTS = ['LeftArm', 'RightArm', 'Trunk', 'LeftLeg', 'RightLeg'] as const

/** The values of the whole body, in the order of the history's chooser. */
export const WHOLE_BODY = [
  'fatPercent',
  'fatKilos',
  'muscleKilos',
  'fatFreeKilos',
  'waterLiters',
  'proteinKilos',
  'mineralKilos',
  'visceralFatLevel',
  'restingKcal',
  'waistHipRatio',
] as const

/** Every value of a result. Which ones a machine prints comes from `GET /machines`. */
export const COMPOSITION_FIELDS = [
  ...WHOLE_BODY,
  ...PARTS.map((part) => `lean${part}Kilos` as const),
  ...PARTS.map((part) => `fat${part}Kilos` as const),
]

export type Part = (typeof PARTS)[number]
export type CompositionField = (typeof COMPOSITION_FIELDS)[number]

/** An element of `GET /machines`, with its fields in the printed order. */
export type MachineInfo = {
  machine: Machine
  fields: { name: CompositionField; required: boolean }[]
}

/** What a machine measured, inside its weight. A value the machine didn't give is null. */
export type Composition = Record<CompositionField, number | null> & {
  machine: Machine
  /** Always there, also when the percentage was typed. */
  fatKilos: number
  /** Of the whole weight, calculated by the API. */
  percents: Record<'fatFree' | 'water' | 'protein' | 'mineral' | 'muscle', number | null> & { fat: number }
  /** Water, protein, minerals and fat are there, and make the whole weight. */
  addsUp: boolean
}
