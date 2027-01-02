import { useSearchParams } from 'react-router'
import { withParams } from '../components/listSearch.ts'
import { ChartCard } from './ChartCard.tsx'
import styles from './ChartCard.module.css'
import { formatWithUnit, type ValueLine } from './valueText.ts'

type ChartCardsProps<Item> = {
  cards: { key: string; title: string; href: string; lines: ValueLine<Item>[] }[]
  /** The newest first: the first one with a value has its latest number. */
  records: Item[]
  /** The ones of the chosen time, oldest first, and its two ends. */
  chart: Item[]
  from: string
  to: string
}

/** A card for each thing that is measured, with the time and the unit of the page in its address. */
export function ChartCards<Item extends { id: number; date: string }>({
  cards,
  records,
  chart,
  from,
  to,
}: ChartCardsProps<Item>) {
  const [params] = useSearchParams()
  const search = withParams(params, { done: null })

  return (
    <ul className={styles.cards}>
      {cards.map(({ key, title, href, lines }) => {
        const latest = records.find((record) => lines.some(({ read }) => read(record) !== null)) ?? records[0]
        return (
          <li key={key}>
            <ChartCard
              href={href + search}
              title={title}
              numbers={lines.map(({ name, short = name, unit, decimals, read }) => ({
                name: short,
                text: formatWithUnit(read(latest), unit, decimals),
              }))}
              date={latest.date}
              showDate={latest !== records[0]}
              points={chart.map((record) => ({
                id: record.id,
                date: record.date,
                values: lines.map(({ read }) => read(record)),
              }))}
              from={from}
              to={to}
            />
          </li>
        )
      })}
    </ul>
  )
}
