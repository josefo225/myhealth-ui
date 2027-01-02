import type { ApiFieldError } from '../api/ApiError.ts'
import { ChoiceField } from '../components/ChoiceField.tsx'
import { Field } from '../components/Field.tsx'
import { FieldGroup } from '../components/FieldGroup.tsx'
import { t } from '../i18n/t.ts'
import styles from './MachineFields.module.css'
import { COMPOSITION_FIELDS, type Composition, type CompositionField, type MachineInfo } from './types.ts'
import { fullLabel, groupOf, shortLabel } from './values.ts'

type MachineFieldsProps = {
  /** The machines to choose from. */
  machines: MachineInfo[]
  /** The saved values; null for a new result. */
  saved: Composition | null
  /** The form's values: `machine`, and one for each field. */
  values: Record<CompositionField | 'machine', string>
  edit: (name: CompositionField | 'machine', value: string) => void
  /** By the name of the input: `composition.fatKilos`. */
  errors: Partial<Record<string, ApiFieldError>>
}

const GROUPS = ['whole', 'lean', 'fat'] as const

/** The machine, and the fields it prints, in its order. */
export function MachineFields({ machines, saved, values, edit, errors }: MachineFieldsProps) {
  const chosen = machines.find(({ machine }) => machine === values.machine)
  // A saved value is always there to correct, also one that the machine doesn't print.
  const extra = COMPOSITION_FIELDS.filter(
    (field) =>
      saved?.machine === values.machine &&
      saved[field] !== null &&
      !chosen?.fields.some(({ name }) => name === field),
  ).map((name) => ({ name, required: false }))
  const fields = chosen ? [...chosen.fields, ...extra] : []
  const has = (field: CompositionField) => fields.some(({ name }) => name === field)
  const leftOut = chosen ? COMPOSITION_FIELDS.filter((field) => values[field].trim() && !has(field)) : []

  return (
    <div className={styles.machine}>
      <h2>{t('machine.result')}</h2>
      {machines.length > 1 ? (
        <ChoiceField
          name="machine"
          label={t('machine.machine')}
          options={machines.map(({ machine }) => ({ value: machine, label: t(`machine.${machine}`) }))}
          value={values.machine}
          onChange={(machine) => edit('machine', machine)}
          error={errors['composition.machine']}
        />
      ) : (
        <p>
          {t('machine.machine')}: <strong>{chosen && t(`machine.${chosen.machine}`)}</strong>
          <input type="hidden" name="machine" value={values.machine} />
        </p>
      )}
      <output>
        {chosen && leftOut.length > 0 && (
          <p className={styles.leftOut}>
            {t('machine.leftOut', {
              machine: t(`machine.${chosen.machine}`),
              values: leftOut.map((field) => `${fullLabel(field)}: ${values[field].trim()}`).join('; '),
            })}
          </p>
        )}
      </output>
      {chosen && <p>{t('machine.asPrinted')}</p>}
      {has('fatPercent') && has('fatKilos') && <p>{t('machine.bothFats')}</p>}
      {has('restingKcal') && <p>{t('machine.resting.text')}</p>}
      <div className={styles.groups}>
        {GROUPS.map((group) => {
          const inGroup = fields.filter(({ name }) => groupOf(name) === group)
          return (
            inGroup.length > 0 && (
              <FieldGroup key={group} label={t(`machine.group.${group}`)}>
                {inGroup.map(({ name, required }) => (
                  <Field
                    key={name}
                    name={`composition.${name}`}
                    label={shortLabel(name)}
                    inputMode="decimal"
                    autoComplete="off"
                    required={required}
                    pattern="[0-9]+([.,][0-9]+)?"
                    title={t('form.number')}
                    value={values[name]}
                    onChange={(event) => edit(name, event.target.value)}
                    error={errors[`composition.${name}`]}
                  />
                ))}
              </FieldGroup>
            )
          )
        })}
      </div>
    </div>
  )
}
