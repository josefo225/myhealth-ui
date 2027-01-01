import { t } from '../i18n/t.ts'
import type { Goal } from './types.ts'

/** "Lose weight, 250 g per week". */
export function goalText({ type, gramsPerWeek }: Goal): string {
  const name = t(`goal.type.${type}`)
  return gramsPerWeek === null ? name : `${name}, ${t('goal.speed.value', { grams: gramsPerWeek })}`
}
