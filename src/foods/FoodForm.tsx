import { useState } from 'react'
import { Link, useFetcher, useLocation } from 'react-router'
import type { ApiError } from '../api/ApiError.ts'
import { ChoiceField } from '../components/ChoiceField.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import { FieldGroup } from '../components/FieldGroup.tsx'
import { formErrorText, readFieldErrors, type CodeFields } from '../components/formErrors.ts'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useEdits } from '../components/useEdits.ts'
import { useFocusError } from '../components/useFocusError.ts'
import { t } from '../i18n/t.ts'
import type { foodAction } from './foodRoutes.ts'
import { FoodValues } from './FoodValues.tsx'
import { PortionFields } from './PortionFields.tsx'
import { isShown, suggestedRow, toKey, toRows, type PortionRow } from './portionRows.ts'
import { NUTRIENTS, type Food, type FoodUnit, type Nutrient } from './types.ts'

type Values = Record<'name' | 'unit' | 'amount' | Nutrient, string>

const UNITS: FoodUnit[] = ['G', 'ML']

/** A number of the label. */
const NUMBER = {
  inputMode: 'decimal',
  autoComplete: 'off',
  required: true,
  pattern: '[0-9]+([.,][0-9]+)?',
} as const

/** Where each error goes, when it comes without its field. `sent` are the names of the portions. */
function codeFields(error: ApiError | undefined, sent: string[]): CodeFields {
  const repeated = String(error?.args.name).toLowerCase()
  const last = sent.findLastIndex((name) => name.trim().toLowerCase() === repeated)
  return {
    'food.nameTaken': 'name',
    'food.unitInUse': 'unit',
    'food.kcalTooHigh': 'nutrients.kcal',
    ...(last >= 0 && { 'food.portionRepeated': `portions[${last}].name` }),
  }
}

/** A food as its label is printed, and its portions. One of the USDA keeps its values. */
export function FoodForm({ food }: { food: Food | null }) {
  const listSearch = listSearchFrom(useLocation())
  const saved: Values = {
    name: food?.name ?? '',
    unit: food?.unit ?? '',
    amount: String(food?.amount ?? ''),
    kcal: String(food?.nutrients.kcal ?? ''),
    proteinGrams: String(food?.nutrients.proteinGrams ?? ''),
    carbsGrams: String(food?.nutrients.carbsGrams ?? ''),
    fatGrams: String(food?.nutrients.fatGrams ?? ''),
  }

  const fetcher = useFetcher<typeof foodAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const { values, changed: valuesChanged, edit } = useEdits(saved, result, saving)
  const unit = UNITS.find((one) => one === values.unit)

  // Null until the user changes them, so after a conflict the form shows the latest ones.
  const [editedRows, setEditedRows] = useState<PortionRow[] | null>(null)
  const savedRows = toRows(food?.portions ?? [])
  const rows = editedRows ?? (food ? savedRows : [suggestedRow(t('food.portion.suggested'))])
  const shownRows = rows.filter((row) => isShown(row, values.amount))
  const changed = valuesChanged || toKey(shownRows, values.amount) !== toKey(savedRows, values.amount)

  // As they were sent: the errors come with their position, which the user can change before trying again.
  const [sent, setSent] = useState<PortionRow[]>([])
  const fields = codeFields(
    error,
    sent.map(({ name }) => name),
  )
  const errors = readFieldErrors(error, fields)
  const formRef = useFocusError(result, saving)
  const taken = error?.code === 'food.nameTaken' ? error.args : null

  const input = (name: 'amount' | Nutrient) => ({
    ...NUMBER,
    title: t('form.number'),
    value: values[name],
    onChange: (event: { target: { value: string } }) => edit(name, event.target.value),
  })

  return (
    <>
      <UnsavedChanges changed={changed} />
      <fetcher.Form method="post" ref={formRef} onSubmit={() => setSent(shownRows)} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(food)} />
        <input type="hidden" name="listSearch" value={listSearch} />
        <Field
          name="name"
          label={t('food.name')}
          hint={t('food.name.hint')}
          wide
          autoComplete="off"
          required
          maxLength={200}
          value={values.name}
          onChange={(event) => edit('name', event.target.value)}
          error={errors.name}
        >
          {taken && (
            <Link to={`/foods/${String(taken.id)}`} state={{ listSearch }} className="button">
              {t(taken.active === false ? 'food.openHidden' : 'food.openTaken')}
            </Link>
          )}
        </Field>
        {food?.usda ? (
          <div>
            <h2 id="values">{t('food.values')}</h2>
            <p>{t('food.usda.locked')}</p>
            <FoodValues food={food} labelledBy="values" />
          </div>
        ) : (
          <>
            <ChoiceField
              name="unit"
              label={t('food.unit')}
              options={UNITS.map((value) => ({ value, label: t(`food.unit.${value}`) }))}
              value={values.unit}
              onChange={(value) => edit('unit', value)}
              error={errors.unit}
            />
            <Field
              name="amount"
              label={t(unit ? `food.amount.${unit}` : 'food.amount')}
              hint={t('food.amount.hint')}
              {...input('amount')}
              error={errors.amount}
            />
            <FieldGroup label={t('food.nutrients')} hint={t('food.nutrients.hint')}>
              {NUTRIENTS.map((name) => (
                <Field
                  key={name}
                  name={`nutrients.${name}`}
                  label={t(`food.nutrient.${name}`)}
                  {...input(name)}
                  error={errors[`nutrients.${name}`]}
                />
              ))}
            </FieldGroup>
          </>
        )}
        <PortionFields
          rows={shownRows}
          onChange={(next) => setEditedRows([...rows.filter((row) => !shownRows.includes(row)), ...next])}
          labelAmount={values.amount}
          unit={unit}
          errorOf={(row, name) => errors[`portions[${sent.findIndex(({ id }) => id === row.id)}].${name}`]}
        />
        {!saving && error && <ErrorMessage error={error} text={formErrorText(error, fields, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
