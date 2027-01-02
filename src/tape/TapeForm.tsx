import { RecordForm } from '../body/RecordForm.tsx'
import { labelWithUnit } from '../charts/valueText.ts'
import { Field } from '../components/Field.tsx'
import { FieldGroup } from '../components/FieldGroup.tsx'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { nameInMeasure, TAPE_MEASURES } from './measures.ts'
import { TAPE_FIELDS, type TapeRecord } from './types.ts'

type TapeFormProps = {
  /** Null for a new one. */
  record: TapeRecord | null
  /** The day of a new record. */
  today: string
}

/** The day, and the measures: none is required, but the API asks for one. */
export function TapeForm({ record, today }: TapeFormProps) {
  return (
    <RecordForm
      record={record}
      saved={record?.measures}
      today={today}
      group="measures"
      names={TAPE_FIELDS}
      code="tapeMeasure"
      typedText={record && t('tape.typed', { date: formatDate(record.date) })}
    >
      {(input) => (
        <>
          <p>{t('tape.how')}</p>
          {TAPE_MEASURES.map((measure) => {
            const { key, fields } = measure
            const how = t(`tape.how.${key}`)
            const inputs = fields.map((field) => (
              <Field
                key={field}
                {...input(field)}
                label={labelWithUnit(nameInMeasure(measure, field), 'cm')}
                // A pair has it once, for both sides.
                hint={fields.length === 1 ? how : undefined}
              />
            ))
            return fields.length === 1 ? (
              inputs
            ) : (
              <FieldGroup key={key} label={t(`tape.${key}`)} hint={how}>
                {inputs}
              </FieldGroup>
            )
          })}
        </>
      )}
    </RecordForm>
  )
}
