import { Link } from 'react-router'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import styles from './ChartCard.module.css'
import { layOut, type ChartPoint } from './chartLayout.ts'
import { ChartLines, LineSample } from './ChartLines.tsx'

type ChartCardProps = {
  /** The address of the whole history. */
  href: string
  title: string
  /** The latest numbers as texts, one for each line. */
  numbers: { name: string; text: string }[]
  /** Their day. */
  date: string
  /** Whether the day is written too: when it isn't the one the user expects. */
  showDate: boolean
  /** As in HistoryChart. */
  points: ChartPoint[]
  from: string
  to: string
}

/** A value, or two of the same kind, with its latest number and a small chart. The whole card opens its history. */
export function ChartCard({ href, title, numbers, date, showDate, points, from, to }: ChartCardProps) {
  const hasValues = points.some(({ values }) => values.some((value) => value !== null))
  const hasNames = numbers.length > 1
  const texts = numbers.map(({ name, text }) => (hasNames ? `${name}: ${text}` : text))
  const label = [title, ...texts, formatDate(date), ...(hasValues ? [] : [t('chart.empty')])].join(', ')

  return (
    <Link to={href} className={styles.card} aria-label={label}>
      <span className={styles.title}>{title}</span>
      <div className={styles.numbers}>
        {numbers.map(({ name, text }, line) => (
          <div key={name} className={hasNames ? styles.number : `${styles.number} ${styles.alone}`}>
            {hasNames && (
              <>
                <LineSample line={line} />
                {name}
              </>
            )}
            <strong>{text}</strong>
          </div>
        ))}
        {showDate && <div className={styles.date}>{formatDate(date)}</div>}
      </div>
      {hasValues ? (
        <div className={styles.chart} aria-hidden="true">
          <svg className={styles.area}>
            <ChartLines points={points} layout={layOut(points, from, to)} />
          </svg>
        </div>
      ) : (
        <div className={styles.noData}>{t('chart.empty')}</div>
      )}
    </Link>
  )
}
