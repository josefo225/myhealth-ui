import { t, type MessageKey } from '../i18n/t.ts'
import type { Composition, Part, WHOLE_BODY } from './types.ts'
import { unitOf } from './values.ts'

/** What the machines measure, as the user sees it: each one has a card with its chart, and its own page. */
export type Measure = {
  /** In the address of its page. */
  key: string
  name: MessageKey
} & (
  | {
      amount: (typeof WHOLE_BODY)[number]
      /** The same as a percentage of the weight, which the API calculates. */
      percent?: keyof Composition['percents']
    }
  | { part: Part }
)

export const WHOLE_BODY_MEASURES: Measure[] = [
  { key: 'fat', name: 'machine.value.fatKilos', amount: 'fatKilos', percent: 'fat' },
  { key: 'muscle', name: 'machine.value.muscleKilos', amount: 'muscleKilos', percent: 'muscle' },
  { key: 'fatFree', name: 'machine.value.fatFreeKilos', amount: 'fatFreeKilos', percent: 'fatFree' },
  { key: 'water', name: 'machine.value.waterLiters', amount: 'waterLiters', percent: 'water' },
  { key: 'protein', name: 'machine.value.proteinKilos', amount: 'proteinKilos', percent: 'protein' },
  { key: 'mineral', name: 'machine.value.mineralKilos', amount: 'mineralKilos', percent: 'mineral' },
  { key: 'visceralFat', name: 'machine.value.visceralFatLevel', amount: 'visceralFatLevel' },
  { key: 'restingCalories', name: 'machine.value.restingKcal', amount: 'restingKcal' },
  { key: 'waistHipRatio', name: 'machine.value.waistHipRatio', amount: 'waistHipRatio' },
]

export const PART_MEASURES: Measure[] = [
  { key: 'leftArm', name: 'machine.part.LeftArm', part: 'LeftArm' },
  { key: 'rightArm', name: 'machine.part.RightArm', part: 'RightArm' },
  { key: 'trunk', name: 'machine.part.Trunk', part: 'Trunk' },
  { key: 'leftLeg', name: 'machine.part.LeftLeg', part: 'LeftLeg' },
  { key: 'rightLeg', name: 'machine.part.RightLeg', part: 'RightLeg' },
]

export const MEASURES = [...WHOLE_BODY_MEASURES, ...PART_MEASURES]

export const historyPath = ({ key }: Measure) => `/body/machines/history/${key}`

/** How the values that exist as both are shown, in `?unit=`. */
export type UnitChoice = 'percent' | 'amount'

export const readUnit = (params: URLSearchParams): UnitChoice =>
  params.get('unit') === 'amount' ? 'amount' : 'percent'

/** A line of a measure's chart, and its column in the list. */
export type MeasureLine = {
  name: string
  /** For a card, which is narrow. */
  short: string
  unit: string
  read: (composition: Composition) => number | null
}

/** One line; for a part of the body, its lean mass and its fat. */
export function linesOf(measure: Measure, choice: UnitChoice): MeasureLine[] {
  if ('part' in measure) {
    const { part } = measure
    const fat = t('machine.value.fatKilos')
    return [
      {
        name: t('machine.lean'),
        short: t('machine.lean.short'),
        unit: 'kg',
        read: (composition) => composition[`lean${part}Kilos`],
      },
      {
        name: fat,
        short: fat,
        unit: 'kg',
        read: (composition) => composition[`fat${part}Kilos`],
      },
    ]
  }
  const { amount, percent } = measure
  const name = t(measure.name)
  return [
    percent && choice === 'percent'
      ? { name, short: name, unit: '%', read: ({ percents }) => percents[percent] }
      : { name, short: name, unit: unitOf(amount), read: (composition) => composition[amount] },
  ]
}
