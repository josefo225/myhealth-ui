import type { ValueLine } from '../charts/valueText.ts'
import { t } from '../i18n/t.ts'
import type { TapeField, TapeRecord } from './types.ts'

/** What the tape measures, in the order of the form. Each one has a card with its chart, and its own page. */
export const TAPE_MEASURES = [
  { key: 'waist', fields: ['waistCm'] },
  { key: 'hips', fields: ['hipsCm'] },
  { key: 'neck', fields: ['neckCm'] },
  { key: 'shoulders', fields: ['shouldersCm'] },
  { key: 'chest', fields: ['chestCm'] },
  { key: 'arms', fields: ['leftArmCm', 'rightArmCm'] },
  { key: 'forearms', fields: ['leftForearmCm', 'rightForearmCm'] },
  { key: 'thighs', fields: ['leftThighCm', 'rightThighCm'] },
  { key: 'calves', fields: ['leftCalfCm', 'rightCalfCm'] },
] as const satisfies { key: string; fields: TapeField[] }[]

export type TapeMeasure = (typeof TAPE_MEASURES)[number]

/** The name of a field next to the name of its measure: a pair only needs the side. */
export function nameInMeasure({ key, fields }: TapeMeasure, field: TapeField): string {
  if (fields.length === 1) {
    return t(`tape.${key}`)
  }
  return t(field === fields[0] ? 'tape.left' : 'tape.right')
}

/** One line, or the left and the right. */
export const linesOf = (measure: TapeMeasure): ValueLine<TapeRecord>[] =>
  measure.fields.map((field) => ({
    name: nameInMeasure(measure, field),
    short: t(field === measure.fields[0] ? 'tape.left.short' : 'tape.right.short'),
    unit: 'cm',
    read: ({ measures }) => measures[field],
  }))
