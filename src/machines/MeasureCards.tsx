import { useSearchParams } from 'react-router'
import { ChartCard } from '../charts/ChartCard.tsx'
import styles from '../charts/ChartCard.module.css'
import { withParams } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import type { Result } from './machineRoutes.ts'
import { historyPath, linesOf, readUnit, type Measure } from './measures.ts'
import { formatWithUnit } from './values.ts'

type MeasureCardsProps = {
  measures: Measure[]
  /** The newest first: the first one with a value has its latest number. */
  results: Result[]
  /** The ones of the chosen time, oldest first, and its two ends. */
  chart: Result[]
  from: string
  to: string
}

/** A card for each value that some result has. */
export function MeasureCards({ measures, results, chart, from, to }: MeasureCardsProps) {
  const [params] = useSearchParams()
  const search = withParams(params, { done: null })

  return (
    <ul className={styles.cards}>
      {measures.map((measure) => {
        const lines = linesOf(measure, readUnit(params))
        const latest = results.find(({ composition }) => lines.some(({ read }) => read(composition) !== null))
        return (
          latest && (
            <li key={measure.key}>
              <ChartCard
                href={historyPath(measure) + search}
                title={t(measure.name)}
                numbers={lines.map(({ short, unit, read }) => ({
                  name: short,
                  text: formatWithUnit(read(latest.composition), unit),
                }))}
                date={latest.date}
                showDate={latest !== results[0]}
                points={chart.map(({ id, date, composition }) => ({
                  id,
                  date,
                  values: lines.map(({ read }) => read(composition)),
                }))}
                from={from}
                to={to}
              />
            </li>
          )
        )
      })}
    </ul>
  )
}
