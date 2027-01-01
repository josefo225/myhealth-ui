import { useFetcher } from 'react-router'
import { ChoiceField } from '../components/ChoiceField.tsx'
import { Field } from '../components/Field.tsx'
import { formErrorText, readFieldErrors } from '../components/formErrors.ts'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useEdits } from '../components/useEdits.ts'
import { useFocusError } from '../components/useFocusError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'
import { GoalError } from './GoalError.tsx'
import styles from './GoalForm.module.css'
import type { goalAction, suggestionLoader } from './goalRoutes.ts'
import { SuggestionResult } from './SuggestionResult.tsx'
import type { Goal } from './types.ts'

type Values = Record<'type' | 'gramsPerWeek' | 'targetKcal', string>

const DEFAULT_SPEED = '250'

const TYPES = (['LOSE', 'MAINTAIN', 'GAIN'] as const).map((type) => ({
  value: type,
  label: t(`goal.type.${type}`),
}))

// From 50 to 900. Checked here because the API doesn't say which field is wrong in a suggestion.
const SPEED_PATTERN = '[5-9][0-9]|[1-8][0-9]{2}|900'

const CODE_FIELDS = { 'goal.targetTooLow': 'targetKcal' }

function savedValues(goal: Goal | null): Values {
  return {
    type: goal?.type ?? '',
    gramsPerWeek: String(goal?.gramsPerWeek ?? DEFAULT_SPEED),
    targetKcal: String(goal?.targetKcal ?? ''),
  }
}

/** The speed the API gets: none to maintain. */
function speedOf({ type, gramsPerWeek }: Values): string {
  return type === 'MAINTAIN' ? '' : gramsPerWeek.trim()
}

function isSamePair(one: Values, other: Values): boolean {
  return one.type === other.type && speedOf(one) === speedOf(other)
}

/** A new goal, which starts as the current one. */
export function GoalForm({ goal }: { goal: Goal | null }) {
  const fetcher = useFetcher<typeof goalAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const formRef = useFocusError(result, saving)
  const saved = savedValues(goal)
  const { values, changed, edit } = useEdits(saved, result, saving)

  // One fetcher: asking again cancels the question before, so the last one wins.
  const suggester = useFetcher<typeof suggestionLoader>()
  const asking = suggester.state !== 'idle'
  const speed = speedOf(values)
  // Only an answer for what the form has now: an old one never goes with a new type or speed.
  const answer =
    suggester.data?.type === values.type && (suggester.data.gramsPerWeek ?? '') === speed
      ? suggester.data.result
      : undefined
  const suggestion = answer?.status === 'saved' ? answer.data : undefined
  const suggestionError = answer?.status === 'error' ? answer.error : undefined

  const errors = readFieldErrors(error, CODE_FIELDS)

  /**
   * The calories belong to a type and a speed: changing one of these removes them, or gives back the saved ones.
   * The three are kept together, so they never mix with another goal that the page loads meanwhile.
   */
  function change(next: Values) {
    edit('type', next.type)
    edit('gramsPerWeek', next.gramsPerWeek)
    edit(
      'targetKcal',
      isSamePair(next, values) ? next.targetKcal : isSamePair(next, saved) ? saved.targetKcal : '',
    )
  }

  function suggest() {
    const form = formRef.current
    const isReady = ['type', 'gramsPerWeek'].every(
      (name) => form?.querySelector<HTMLInputElement>(`[name="${name}"]`)?.reportValidity() ?? true,
    )
    if (isReady) {
      const query = new URLSearchParams({ type: values.type, ...(speed && { gramsPerWeek: speed }) })
      void suggester.load(`/more/goal/suggestion?${query.toString()}`)
    }
  }

  return (
    <>
      <UnsavedChanges changed={changed} />
      {!saving && result?.status === 'saved' && <SavedMessage text={t('goal.saved')} />}
      <fetcher.Form method="post" ref={formRef} className={page.form}>
        <ChoiceField
          name="type"
          label={t('goal.type')}
          options={TYPES}
          value={values.type}
          onChange={(type) => change({ ...values, type })}
          error={errors.type}
        />
        {values.type !== 'MAINTAIN' && (
          <Field
            name="gramsPerWeek"
            label={t('goal.speed')}
            hint={t('goal.speed.hint')}
            inputMode="numeric"
            autoComplete="off"
            required
            pattern={SPEED_PATTERN}
            title={t('goal.speed.title')}
            value={values.gramsPerWeek}
            onChange={(event) => change({ ...values, gramsPerWeek: event.target.value })}
            error={errors.gramsPerWeek}
          />
        )}
        {/* In one piece: what appears inside it is announced. */}
        <div className={styles.ask}>
          <button type="button" onClick={suggest}>
            {t(asking ? 'goal.suggesting' : 'goal.suggest')}
          </button>
          <div className={suggestion && styles.suggestion}>
            <output>{suggestion && <SuggestionResult suggestion={suggestion} />}</output>
            {suggestion && (
              <button
                type="button"
                onClick={() => change({ ...values, targetKcal: String(suggestion.targetKcal) })}
              >
                {t('goal.suggestion.use', { kcal: suggestion.targetKcal })}
              </button>
            )}
          </div>
        </div>
        {suggestionError && <GoalError error={suggestionError} text={translateError(suggestionError)} />}
        <Field
          name="targetKcal"
          label={t('goal.target')}
          hint={t('goal.target.hint')}
          inputMode="numeric"
          autoComplete="off"
          required
          pattern="[0-9]+"
          title={t('goal.wholeNumber')}
          value={values.targetKcal}
          onChange={(event) => change({ ...values, targetKcal: event.target.value })}
          error={errors.targetKcal}
        />
        {!saving && error && <GoalError error={error} text={formErrorText(error, CODE_FIELDS, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
