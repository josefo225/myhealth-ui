import { t } from '../i18n/t.ts'
import { COMPOSITION_FIELDS, PARTS, WHOLE_BODY, type Composition, type CompositionField } from './types.ts'

const UNITS = { Percent: '%', Kilos: 'kg', Liters: 'L', Kcal: 'kcal' }

/** The decimals of a list, so its numbers line up. Any other value is shown as it came. */
const DECIMALS: Partial<Record<string, number>> = { '%': 1, kg: 2, L: 2 }

/** '' for a value without a unit, such as a level. */
export function unitOf(field: CompositionField): string {
  return Object.entries(UNITS).find(([ending]) => field.endsWith(ending))?.[1] ?? ''
}

/** The group of a value in the form: the whole body, or the lean mass or the fat of each part. */
export function groupOf(field: CompositionField): 'whole' | 'lean' | 'fat' {
  if (PARTS.every((part) => !field.includes(part))) {
    return 'whole'
  }
  return field.startsWith('lean') ? 'lean' : 'fat'
}

/** "Left arm (kg)", inside its group; "Water (L)". */
export function shortLabel(field: CompositionField): string {
  return labelOf(field, 'part')
}

/** "Fat, left arm (kg)": where nothing else says the group. */
export function fullLabel(field: CompositionField): string {
  return labelOf(field, field.startsWith('lean') ? 'leanOf' : 'fatOf')
}

/** The name of a part of the body is a whole text in each group: a language can't build it from its pieces. */
function labelOf(field: CompositionField, partTexts: 'part' | 'leanOf' | 'fatOf'): string {
  const whole = WHOLE_BODY.find((one) => one === field)
  const part = PARTS.find((one) => field.includes(one))
  const name = whole ? t(`machine.value.${whole}`) : part ? t(`machine.${partTexts}.${part}`) : field
  return labelWithUnit(name, unitOf(field))
}

/** "Water (L)". */
export function labelWithUnit(name: string, unit: string): string {
  return unit ? `${name} (${unit})` : name
}

/** '–' without a value: never 0. */
export function formatValue(value: number | null, unit: string): string {
  if (value === null) {
    return '–'
  }
  const decimals = DECIMALS[unit]
  return decimals === undefined ? String(value) : value.toFixed(decimals)
}

/** "46.20 L". */
export function formatWithUnit(value: number | null, unit: string): string {
  const text = formatValue(value, unit)
  return value === null || !unit ? text : `${text}\u00a0${unit}`
}

/** The saved values as the form's texts: '' for the missing ones. */
export function toFormValues(composition: Composition | null): Record<CompositionField, string> {
  const texts = COMPOSITION_FIELDS.map((field) => [field, String(composition?.[field] ?? '')])
  return Object.fromEntries(texts)
}
