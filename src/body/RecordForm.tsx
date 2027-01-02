import type { ReactNode } from 'react'
import { Link, useFetcher, useLocation } from 'react-router'
import type { ApiFieldError } from '../api/ApiError.ts'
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
import { t } from '../i18n/t.ts'
import type { BodyRecord, saveRecord } from './recordRoutes.ts'
import { sectionOf } from './sections.ts'

/** What an input needs for one of the numbers. */
type NumberInput = {
  name: string
  inputMode: 'decimal'
  autoComplete: 'off'
  pattern: string
  title: string
  value: string
  onChange: (event: { target: { value: string } }) => void
  error: ApiFieldError | undefined
}

type RecordFormProps<Name extends string> = {
  /** Null for a new one. */
  record: BodyRecord | null
  /** The numbers of the record. */
  saved: Record<Name, number | null> | undefined
  /** The day of a new record. */
  today: string
  /** Where the API has the numbers: `folds`. */
  group: string
  /** The ones the form asks. */
  names: readonly Name[]
  /** How the codes of its errors start: `skinfold`. */
  code: string
  /** Shown when the day already had this record, and the form starts with what was typed for a new one. */
  typedText: string | null
  children: (input: (name: Name) => NumberInput) => ReactNode
}

/** The form of a record that is a day and a group of numbers. `saveRecord` saves it. */
export function RecordForm<Name extends string>({
  record,
  saved,
  today,
  group,
  names,
  code,
  typedText,
  children,
}: RecordFormProps<Name>) {
  const location = useLocation()
  const listSearch = listSearchFrom(location)
  const typed = typedFrom(location.state)

  const fetcher = useFetcher<typeof saveRecord>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const codeFields = {
    [`${code}.dateTaken`]: 'date',
    [`${code}.futureDate`]: 'date',
    [`${code}.dateTooOld`]: 'date',
  }
  const errors = readFieldErrors(error, codeFields)
  const formRef = useFocusError(result, saving)
  const start: Record<string, string> = {
    date: record?.date ?? today,
    ...Object.fromEntries(names.map((name) => [name, String(saved?.[name] ?? '')])),
  }
  const { values, changed, edit } = useEdits(start, result, saving, typed)

  // The day now, not when the page opened. A record saved before travelling west can be from tomorrow.
  const now = useToday()
  const lastDay = record && record.date > now ? record.date : now

  /** What the form of a day that is taken starts with. An empty field never removes what that day has. */
  const typedNumbers = () =>
    Object.fromEntries(names.map((name) => [name, values[name]]).filter(([, value]) => value.trim()))

  return (
    <>
      <UnsavedChanges changed={changed} />
      {typedText && typed && changed && <p>{typedText}</p>}
      <fetcher.Form method="post" ref={formRef} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(record)} />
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
          {error?.code === `${code}.dateTaken` && !record && (
            <Link
              to={`${sectionOf(location.pathname).items}/on/${String(error.args.date)}`}
              state={{ listSearch, typed: typedNumbers() }}
              className="button"
            >
              {t('weight.editTaken')}
            </Link>
          )}
        </Field>
        {children((name) => ({
          name: `${group}.${name}`,
          inputMode: 'decimal',
          autoComplete: 'off',
          pattern: '[0-9]+([.,][0-9]+)?',
          title: t('form.number'),
          value: values[name],
          onChange: (event) => edit(name, event.target.value),
          error: errors[`${group}.${name}`],
        }))}
        {!saving && error && <ErrorMessage error={error} text={formErrorText(error, codeFields, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
