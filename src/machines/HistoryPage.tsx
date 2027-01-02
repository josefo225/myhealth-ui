import { useLoaderData, useSearchParams } from 'react-router'
import { readUnit } from '../charts/unit.ts'
import { ValueHistory } from '../charts/ValueHistory.tsx'
import { t } from '../i18n/t.ts'
import { DONE } from './done.ts'
import type { historyLoader } from './machineRoutes.ts'
import { linesOf, type Measure } from './measures.ts'
import { unitOf } from './values.ts'

/** One value of the machines over time, or the lean mass and the fat of a part: its chart, and every result. */
export function HistoryPage({ measure }: { measure: Measure }) {
  const history = useLoaderData<typeof historyLoader>()
  const [params] = useSearchParams()

  return (
    <ValueHistory
      title={t(measure.name)}
      section={{ title: t('machine.title'), path: '/body/machines', backLabel: t('machine.back') }}
      from={measure.key}
      list={{ title: t('machine.list.title'), hint: t('machine.list.hint') }}
      history={history}
      lines={linesOf(measure, readUnit(params))}
      source={{
        label: t('machine.machine'),
        read: ({ composition }) => t(`machine.${composition.machine}`),
      }}
      amount={'percent' in measure ? unitOf(measure.amount) : undefined}
      done={DONE[params.get('done') ?? '']}
    />
  )
}
