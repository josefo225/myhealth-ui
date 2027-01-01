import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import styles from './GoalForm.module.css'
import type { Suggestion } from './types.ts'

/** What the API suggests and why. Every number is the API's. */
export function SuggestionResult({ suggestion }: { suggestion: Suggestion }) {
  const { burnedKcal, targetKcal, minTargetKcal, kilos, weightDate } = suggestion
  return (
    <>
      <p className={styles.target}>{t('goal.suggestion.target', { kcal: targetKcal })}</p>
      {suggestion.limited && <p>{limitText(suggestion)}</p>}
      <p>{expectedText(suggestion)}</p>
      <p className={styles.why}>
        {t('goal.suggestion.why', { burned: burnedKcal, kilos, date: formatDate(weightDate) })}{' '}
        {t('goal.suggestion.min', { min: minTargetKcal })}
      </p>
    </>
  )
}

function limitText({ targetKcal, minTargetKcal, gramsPerWeek }: Suggestion): string {
  const limit = t(targetKcal === minTargetKcal ? 'goal.limited.low' : 'goal.limited.high')
  return gramsPerWeek === null ? limit : `${limit} ${t('goal.limited.asked', { grams: gramsPerWeek })}`
}

function expectedText({ type, expectedGramsPerWeek: grams }: Suggestion): string {
  if (type === 'LOSE' && grams >= 0) {
    return t('goal.expected.noLoss')
  }
  if (grams === 0) {
    return t('goal.expected.same')
  }
  return t(grams < 0 ? 'goal.expected.lose' : 'goal.expected.gain', { grams: Math.abs(grams) })
}
