import type { UnitChoice } from '../charts/unit.ts'
import type { ValueLine } from '../charts/valueText.ts'
import { t } from '../i18n/t.ts'
import type { Sex } from '../profile/types.ts'
import type { Fold, MethodInfo, Session, SkinfoldMethod } from './types.ts'

export const foldsOf = ({ maleFolds, femaleFolds }: MethodInfo, sex: Sex): Fold[] =>
  sex === 'MALE' ? maleFolds : femaleFolds

/**
 * The methods a session is about: the user's, and the ones it has a result of. Without any, for example after turning
 * the methods off and correcting the sex, all of them, because the session needs the folds of one.
 */
export function methodsOf(session: Session | null, methods: MethodInfo[], mine: SkinfoldMethod[]) {
  const found = methods.filter(
    ({ method }) => mine.includes(method) || session?.results.some((result) => result.method === method),
  )
  return found.length > 0 ? found : methods
}

/** The fat of a method, in the chosen unit. */
export function fatLine(method: SkinfoldMethod, choice: UnitChoice): ValueLine<Session> {
  const field = choice === 'percent' ? 'fatPercent' : 'fatKilos'
  return {
    name: t('machine.value.fatKilos'),
    unit: choice === 'percent' ? '%' : 'kg',
    decimals: 1,
    read: ({ results }) => results.find((result) => result.method === method)?.[field] ?? null,
  }
}
