import { useState } from 'react'
import { Link, useFetcher, useLocation } from 'react-router'
import type { ApiError } from '../api/ApiError.ts'
import { sectionOf } from '../body/sections.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import { formErrorText, readFieldErrors, type CodeFields } from '../components/formErrors.ts'
import { Icon } from '../components/Icon.tsx'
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
import { MachineFields } from '../machines/MachineFields.tsx'
import type { CompositionField, Machine, MachineInfo } from '../machines/types.ts'
import { toFormValues } from '../machines/values.ts'
import type { Weight } from './types.ts'
import type { weightAction } from './weightRoutes.ts'

type WeightFormProps = {
  /** Null for a new one. */
  weight: Weight | null
  /** The day of a new weight. */
  today: string
  /** Every machine with its fields. */
  machines: MachineInfo[]
  /** The ones the user has. */
  mine: Machine[]
}

type Values = Record<'date' | 'kilos' | 'machine' | CompositionField, string>

/** Where each error goes, when it comes without its field. */
function codeFields(error: ApiError | undefined): CodeFields {
  return {
    'weight.dateTaken': 'date',
    'weight.futureDate': 'date',
    'weight.dateTooOld': 'date',
    'weight.fatMissing': 'composition.fatPercent',
    'weight.partTooHeavy': `composition.${String(error?.args.field)}`,
  }
}

export function WeightForm({ weight, today, machines, mine }: WeightFormProps) {
  const location = useLocation()
  const section = sectionOf(location.pathname)
  const listSearch = listSearchFrom(location)
  // Typed for a new weight, on a day that already had this one.
  const typed = typedFrom(location.state)

  const composition = weight?.composition ?? null
  // A machine that is turned off in the profile can still be corrected, but not added.
  const options = machines.filter(({ machine }) => mine.includes(machine) || machine === composition?.machine)
  const saved: Values = {
    date: weight?.date ?? today,
    kilos: String(weight?.kilos ?? ''),
    machine: composition?.machine ?? (options.length === 1 ? options[0].machine : ''),
    ...toFormValues(composition),
  }

  const fetcher = useFetcher<typeof weightAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const fields = codeFields(error)
  const errors = readFieldErrors(error, fields)
  const formRef = useFocusError(result, saving)
  const { values, changed, edit } = useEdits(saved, result, saving, typed)

  // The machine's part stays open when its values are removed somewhere else: nothing typed disappears.
  const [isOpen, setOpen] = useState(
    section.name === 'machines' || composition !== null || typed?.machine !== undefined,
  )
  const hasResult = options.length > 0 && (isOpen || composition !== null)

  // The day now, not when the page opened. A weight saved before travelling west can be from tomorrow.
  const now = useToday()
  const lastDay = weight && weight.date > now ? weight.date : now

  /** What the form of a day that is taken starts with. An empty field never removes what that day has. */
  function typedValues() {
    const { date: _, ...others } = values
    const shown = hasResult ? others : { kilos: others.kilos }
    return Object.fromEntries(Object.entries(shown).filter(([, value]) => value.trim()))
  }

  return (
    <>
      <UnsavedChanges changed={changed} />
      {weight && typed && changed && (
        <p>{t('weight.typed', { date: formatDate(weight.date), kilos: weight.kilos })}</p>
      )}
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
          {error?.code === 'weight.dateTaken' && !weight && (
            <Link
              to={`${section.items}/on/${String(error.args.date)}`}
              state={{ listSearch, typed: typedValues() }}
              className="button"
            >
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
        {hasResult && (
          <MachineFields machines={options} saved={composition} values={values} edit={edit} errors={errors} />
        )}
        {options.length > 0 && section.name === 'weights' && !composition && (
          <button type="button" onClick={() => setOpen(!isOpen)}>
            {!isOpen && <Icon name="plus" />}
            {t(isOpen ? 'machine.leaveOut' : 'machine.add')}
          </button>
        )}
        {!saving && error && <ErrorMessage error={error} text={formErrorText(error, fields, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
