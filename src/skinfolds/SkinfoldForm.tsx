import { RecordForm } from '../body/RecordForm.tsx'
import { labelWithUnit } from '../charts/valueText.ts'
import { Field } from '../components/Field.tsx'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import type { Sex } from '../profile/types.ts'
import { foldsOf, methodsOf } from './methods.ts'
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

/** The day, and only the folds that the methods need for the user's sex. */
export function SkinfoldForm({ session, today, methods, mine, sex }: SkinfoldFormProps) {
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

  return (
    <RecordForm
      record={session}
      saved={session?.folds}
      today={today}
      group="folds"
      names={folds}
      code="skinfold"
      typedText={session && t('skinfold.typed', { date: formatDate(session.date) })}
    >
      {(input) => (
        <>
          <p>{t('skinfold.how')}</p>
          {folds.map((fold) => (
            <Field
              key={fold}
              {...input(fold)}
              label={labelWithUnit(t(`skinfold.fold.${fold}`), 'mm')}
              hint={hintOf(fold)}
              required={needing(fold).length === asked.length}
            />
          ))}
        </>
      )}
    </RecordForm>
  )
}
