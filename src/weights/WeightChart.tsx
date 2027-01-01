import { fromDayNumber, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { axisTicks } from './chartScale.ts'
import type { Weight } from './types.ts'
import styles from './WeightChart.module.css'

type WeightChartProps = {
  /** Oldest first, at least one. */
  weights: Weight[]
  /** The first and the last day of the chart, also without a weight on them. */
  from: string
  to: string
}

/** In pixels, inside the 14rem (224 px) of the drawing: the rest is for the dates below. */
const TOP = 8
const BOTTOM = 192
/** With more, the circles would cover the line. */
const MAX_CIRCLES = 45
/** The first, the middle and the last date, inside the drawing. */
const ANCHORS = ['start', 'middle', 'end'] as const

/**
 * The weights as a line. The horizontal positions are percentages, so it fits any width with texts of the same
 * size, and the distance between two weights is the real one in days. It only draws what the API gave.
 */
export function WeightChart({ weights, from, to }: WeightChartProps) {
  const ticks = axisTicks(weights.map(({ kilos }) => kilos))
  const [lowest, highest] = [ticks[0], ticks[ticks.length - 1]]
  const y = (kilos: number) => BOTTOM - ((kilos - lowest) / (highest - lowest)) * (BOTTOM - TOP)

  const [start, end] = [toDayNumber(from), toDayNumber(to)]
  const x = (day: string) => `${((toDayNumber(day) - start) / (end - start)) * 100}%`
  const dates = [from, fromDayNumber(Math.round((start + end) / 2)), to]

  const points = weights.map(({ id, date, kilos }) => ({ id, x: x(date), y: y(kilos) }))
  const [first, last] = [weights[0], weights[weights.length - 1]]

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
          {points.slice(1).map((point, index) => (
            <line
              key={point.id}
              className={styles.line}
              x1={points[index].x}
              y1={points[index].y}
              x2={point.x}
              y2={point.y}
            />
          ))}
          {(points.length > MAX_CIRCLES ? points.slice(-1) : points).map((point) => (
            <circle key={point.id} className={styles.point} cx={point.x} cy={point.y} r={4} />
          ))}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        {weights.length === 1
          ? t('weight.chart.one', { kilos: first.kilos, date: formatDate(first.date) })
          : t('weight.chart.many', {
              count: weights.length,
              first: first.kilos,
              firstDate: formatDate(first.date),
              last: last.kilos,
              lastDate: formatDate(last.date),
            })}
      </figcaption>
    </figure>
  )
}
