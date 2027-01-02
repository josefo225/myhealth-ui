import { useLoaderData, useSearchParams } from 'react-router'
import { readUnit } from '../charts/unit.ts'
import { ValueHistory } from '../charts/ValueHistory.tsx'
import { t } from '../i18n/t.ts'
import { DONE } from './done.ts'
import { fatLine } from './methods.ts'
import type { skinfoldHistoryLoader } from './skinfoldRoutes.ts'
import type { SkinfoldMethod } from './types.ts'

/** The body fat of one method over time, and every session, also the ones without its result. */
export function SkinfoldHistoryPage({ method }: { method: SkinfoldMethod }) {
  const history = useLoaderData<typeof skinfoldHistoryLoader>()
  const [params] = useSearchParams()

  return (
    <ValueHistory
      title={t(`skinfold.method.${method}`)}
      section={{ title: t('skinfold.title'), path: '/body/skinfolds', backLabel: t('skinfold.back') }}
      from={method}
      list={{ title: t('skinfold.list.title'), hint: t('skinfold.list.hint') }}
      history={history}
      lines={[fatLine(method, readUnit(params))]}
      amount="kg"
      done={DONE[params.get('done') ?? '']}
    />
  )
}
