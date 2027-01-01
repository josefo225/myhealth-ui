import { fromDayNumber, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { axisTicks } from './chartScale.ts'
import styles from './HistoryChart.module.css'

export type ChartPoint = {
  id: number
  date: string
  /** Null for a record without this value: a gap in the line, never 0. */
  value: number | null
  /** What measured it. Where it changes, a jump may not be a real change, so the chart marks it. */
  source?: string
}

type HistoryChartProps = {
  /** Oldest first. */
  points: ChartPoint[]
  /** The first and the last day of the chart, also without a point on them. */
  from: string
  to: string
  /** '' for a value without a unit. */
  unit: string
}

/** In pixels, inside the 14rem (224 px) of the drawing: the rest is for the dates below. */
const TOP = 8
const BOTTOM = 192
/** With more, the circles would cover the line. */
const MAX_CIRCLES = 45
/** With more, the text only counts them: the list has each one. */
const MAX_CHANGES = 3
/** The first, the middle and the last date, inside the drawing. */
const ANCHORS = ['start', 'middle', 'end'] as const

const hasValue = (point: ChartPoint | undefined): point is ChartPoint & { value: number } =>
  point !== undefined && point.value !== null

/**
 * One value over time, as a line. The horizontal positions are percentages, so it fits any width with texts of the
 * same size, and the distance between two points is the real one in days. It only draws what the API gave.
 */
export function HistoryChart({ points, from, to, unit }: HistoryChartProps) {
  const measured = points.filter(hasValue)
  if (measured.length === 0) {
    return <p className={styles.noData}>{t('chart.empty')}</p>
  }

  const ticks = axisTicks(measured.map(({ value }) => value))
  const [lowest, highest] = [ticks[0], ticks[ticks.length - 1]]
  const y = (value: number) => BOTTOM - ((value - lowest) / (highest - lowest)) * (BOTTOM - TOP)

  const [start, end] = [toDayNumber(from), toDayNumber(to)]
  const x = (day: string) => `${((toDayNumber(day) - start) / (end - start)) * 100}%`
  const dates = [from, fromDayNumber(Math.round((start + end) / 2)), to]

  // A line joins two records in a row that have the value.
  const lines = points.flatMap((point, index) => {
    const previous = points[index - 1]
    return hasValue(previous) && hasValue(point) ? [{ previous, point }] : []
  })
  const isAlone = (point: ChartPoint) =>
    !lines.some((line) => line.previous === point || line.point === point)
  const circles =
    measured.length > MAX_CIRCLES
      ? measured.filter((point, index) => index === measured.length - 1 || isAlone(point))
      : measured
  const changes = measured.flatMap((point, index) => {
    const before = measured[index - 1]?.source
    return before !== undefined && before !== point.source ? [{ ...point, before }] : []
  })

  const write = (value: number) => (unit ? `${value}\u00a0${unit}` : String(value))
  const [first, last] = [measured[0], measured[measured.length - 1]]

  return (
    <figure className={styles.chart}>
      {/* The caption and the list say the same as the drawing. */}
      <div className={styles.plot} aria-hidden="true">
        <svg className={styles.axis}>
          {ticks.map((tick) => (
            <text key={tick} x="100%" y={y(tick)} dy="0.35em" textAnchor="end">
              {tick}
            </text>
          ))}
        </svg>
        <svg className={styles.area}>
          {ticks.map((tick) => (
            <line key={tick} className={styles.grid} x1="0%" x2="100%" y1={y(tick)} y2={y(tick)} />
          ))}
          {dates.map((date, index) => (
            <text key={date} x={x(date)} y={BOTTOM + 24} textAnchor={ANCHORS[index]}>
              {formatDate(date)}
            </text>
          ))}
          {changes.map(({ id, date }) => (
            <line key={id} className={styles.change} x1={x(date)} x2={x(date)} y1={TOP} y2={BOTTOM} />
          ))}
          {lines.map(({ previous, point }) => (
            <line
              key={point.id}
              className={styles.line}
              x1={x(previous.date)}
              y1={y(previous.value)}
              x2={x(point.date)}
              y2={y(point.value)}
            />
          ))}
          {circles.map(({ id, date, value }) => (
            <circle key={id} className={styles.point} cx={x(date)} cy={y(value)} r={4} />
          ))}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        <p>
          {measured.length === 1
            ? t('chart.one', { value: write(first.value), date: formatDate(first.date) })
            : t('chart.many', {
                count: measured.length,
                first: write(first.value),
                firstDate: formatDate(first.date),
                last: write(last.value),
                lastDate: formatDate(last.date),
              })}
        </p>
        {changes.length > 0 && (
          <p>
            {changes.length > MAX_CHANGES
              ? t('chart.changes.count', { count: changes.length })
              : t('chart.changes', {
                  changes: changes
                    .map(({ date, before, source }) =>
                      t('chart.change', { date: formatDate(date), before, after: source ?? '' }),
                    )
                    .join('; '),
                })}{' '}
            {t('chart.changes.why')}
          </p>
        )}
      </figcaption>
    </figure>
  )
}
