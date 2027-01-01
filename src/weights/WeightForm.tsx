import { Link, useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import { formErrorText, readFieldErrors } from '../components/formErrors.ts'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useEdits } from '../components/useEdits.ts'
import { useFocusError } from '../components/useFocusError.ts'
import { useToday } from '../components/useToday.ts'
import { t } from '../i18n/t.ts'
import type { Weight } from './types.ts'
import type { weightAction } from './weightRoutes.ts'

type WeightFormProps = {
  /** Null for a new one. */
  weight: Weight | null
  /** The day of a new weight. */
  today: string
  /** The query of the list to go back to. */
  listSearch: string
}

const CODE_FIELDS = {
  'weight.dateTaken': 'date',
  'weight.futureDate': 'date',
  'weight.dateTooOld': 'date',
  // Only when the weight has a machine's values: the new kilos are less than one of them.
  'weight.partTooHeavy': 'kilos',
}

export function WeightForm({ weight, today, listSearch }: WeightFormProps) {
  const fetcher = useFetcher<typeof weightAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const errors = readFieldErrors(error, CODE_FIELDS)
  const formRef = useFocusError(result, saving)
  const { values, changed, edit } = useEdits(
    { date: weight?.date ?? today, kilos: String(weight?.kilos ?? '') },
    result,
    saving,
  )
  // The day now, not when the page opened. A weight saved before travelling west can be from tomorrow.
  const now = useToday()
  const lastDay = weight && weight.date > now ? weight.date : now
  // The form doesn't show the machine's values, so their errors have no field to go next to.
  const compositionRefused = Object.keys(errors).some((field) => field.startsWith('composition'))

  return (
    <>
      <UnsavedChanges changed={changed} />
      <fetcher.Form method="post" ref={formRef} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(weight)} />
        <input type="hidden" name="listSearch" value={listSearch} />
        <Field
          name="date"
          label={t('weight.date')}
          type="date"
          autoComplete="off"
          required
          max={lastDay}
          value={values.date}
          onChange={(event) => edit('date', event.target.value)}
          error={errors.date}
        >
          {error?.code === 'weight.dateTaken' && (
            <Link to={`/body/weights/on/${String(error.args.date)}`} className="button">
              {t('weight.editTaken')}
            </Link>
          )}
        </Field>
        <Field
          name="kilos"
          label={t('weight.kilos')}
          hint={t('weight.kilos.hint')}
          inputMode="decimal"
          autoComplete="off"
          required
          pattern="[0-9]+([.,][0-9]+)?"
          title={t('weight.kilos.hint')}
          value={values.kilos}
          onChange={(event) => edit('kilos', event.target.value)}
          error={errors.kilos}
        />
        {!saving && error && (
          <ErrorMessage
            error={error}
            text={
              compositionRefused ? t('weight.compositionRefused') : formErrorText(error, CODE_FIELDS, changed)
            }
          />
        )}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
