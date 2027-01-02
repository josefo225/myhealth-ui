import { useLoaderData, useSearchParams } from 'react-router'
import { ValueHistory } from '../charts/ValueHistory.tsx'
import { t } from '../i18n/t.ts'
import { DONE } from './done.ts'
import { linesOf, type TapeMeasure } from './measures.ts'
import type { tapeHistoryLoader } from './tapeRoutes.ts'

/** One measure of the tape over time, and every record, also the ones without it. */
export function TapeHistoryPage({ measure }: { measure: TapeMeasure }) {
  const history = useLoaderData<typeof tapeHistoryLoader>()
  const [params] = useSearchParams()

  return (
    <ValueHistory
      title={t(`tape.${measure.key}`)}
      section={{ title: t('tape.title'), path: '/body/tape-measures', backLabel: t('tape.back') }}
      from={measure.key}
      list={{ title: t('tape.list.title'), hint: t('tape.list.hint') }}
      history={history}
      lines={linesOf(measure)}
      done={DONE[params.get('done') ?? '']}
    />
  )
}
