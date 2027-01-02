import { Link, useFetcher, useLocation } from 'react-router'
import { labelWithUnit } from '../charts/valueText.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import { formErrorText, readFieldErrors } from '../components/formErrors.ts'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { typedFrom } from '../components/typedState.ts'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useEdits } from '../components/useEdits.ts'
import { useFocusError } from '../components/useFocusError.ts'
import { useToday } from '../components/useToday.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import type { Sex } from '../profile/types.ts'
import { foldsOf, methodsOf } from './methods.ts'
import type { sessionAction } from './skinfoldRoutes.ts'
import { FOLDS, type Fold, type MethodInfo, type Session, type SkinfoldMethod } from './types.ts'

type SkinfoldFormProps = {
  /** Null for a new one. */
  session: Session | null
  /** The day of a new session. */
  today: string
  /** Every method with its folds. */
  methods: MethodInfo[]
  /** The ones the user has. */
  mine: SkinfoldMethod[]
  sex: Sex
}

type Values = Record<'date' | Fold, string>

const CODE_FIELDS = {
  'skinfold.dateTaken': 'date',
  'skinfold.futureDate': 'date',
  'skinfold.dateTooOld': 'date',
}

function savedValues(session: Session | null, today: string): Values {
  const folds = FOLDS.map((fold) => [fold, String(session?.folds[fold] ?? '')])
  return { date: session?.date ?? today, ...Object.fromEntries(folds) }
}

/** The day, and only the folds that the methods need for the user's sex. */
export function SkinfoldForm({ session, today, methods, mine, sex }: SkinfoldFormProps) {
  const location = useLocation()
  const listSearch = listSearchFrom(location)
  // Typed for a new session, on a day that already had this one.
  const typed = typedFrom(location.state)

  const fetcher = useFetcher<typeof sessionAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const errors = readFieldErrors(error, CODE_FIELDS)
  const formRef = useFocusError(result, saving)
  const { values, changed, edit } = useEdits(savedValues(session, today), result, saving, typed)

  const asked = methodsOf(session, methods, mine)
  const needing = (fold: Fold) => asked.filter((method) => foldsOf(method, sex).includes(fold))
  // A saved fold is always there to correct, also one that no method needs now: the API removes the ones it doesn't get.
  const folds = FOLDS.filter((fold) => needing(fold).length > 0 || (session?.folds[fold] ?? null) !== null)

  /** How to measure it. A fold that not every method needs can be left out. */
  function hintOf(fold: Fold): string {
    const how = t(fold === 'chestMm' ? `skinfold.how.chestMm.${sex}` : `skinfold.how.${fold}`)
    const users = needing(fold)
    if (users.length === asked.length) {
      return how
    }
    const names = users.map(({ method }) => t(`skinfold.method.${method}`)).join(', ')
    return `${how} ${names ? t('skinfold.onlyFor', { methods: names }) : t('skinfold.notNeeded')}`
  }

  // The day now, not when the page opened. A session saved before travelling west can be from tomorrow.
  const now = useToday()
  const lastDay = session && session.date > now ? session.date : now

  /** What the form of a day that is taken starts with. An empty field never removes what that day has. */
  const typedFolds = () =>
    Object.fromEntries(folds.map((fold) => [fold, values[fold]]).filter(([, value]) => value.trim()))

  return (
    <>
      <UnsavedChanges changed={changed} />
      {session && typed && changed && <p>{t('skinfold.typed', { date: formatDate(session.date) })}</p>}
      <fetcher.Form method="post" ref={formRef} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(session)} />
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
          {error?.code === 'skinfold.dateTaken' && !session && (
            <Link
              to={`/body/skinfolds/on/${String(error.args.date)}`}
              state={{ listSearch, typed: typedFolds() }}
              className="button"
            >
              {t('weight.editTaken')}
            </Link>
          )}
        </Field>
        <p>{t('skinfold.how')}</p>
        {folds.map((fold) => (
          <Field
            key={fold}
            name={`folds.${fold}`}
            label={labelWithUnit(t(`skinfold.fold.${fold}`), 'mm')}
            hint={hintOf(fold)}
            inputMode="decimal"
            autoComplete="off"
            required={needing(fold).length === asked.length}
            pattern="[0-9]+([.,][0-9]+)?"
            title={t('skinfold.number')}
            value={values[fold]}
            onChange={(event) => edit(fold, event.target.value)}
            error={errors[`folds.${fold}`]}
          />
        ))}
        {!saving && error && <ErrorMessage error={error} text={formErrorText(error, CODE_FIELDS, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
