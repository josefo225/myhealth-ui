import { useSearchParams } from 'react-router'
import { t } from '../i18n/t.ts'
import { ParamLinks } from './ParamLinks.tsx'
import { readRange, type Range } from './range.ts'

/** The time the charts of the page show, in `?range=`. */
export function RangeLinks({ start }: { start: Range }) {
  const [params] = useSearchParams()
  return (
    <ParamLinks
      param="range"
      label={t('chart.range')}
      options={[
        { value: 'months', label: t('chart.months') },
        { value: 'year', label: t('chart.year') },
      ]}
      current={readRange(params, start)}
      start={start}
    />
  )
}
