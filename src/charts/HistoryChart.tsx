import { fromDayNumber, toDayNumber } from '../components/days.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { layOut, type ChartPoint } from './chartLayout.ts'
import { ChartLines, LineSample } from './ChartLines.tsx'
import styles from './HistoryChart.module.css'

type HistoryChartProps = {
  /** Oldest first. */
  points: ChartPoint[]
  /** The name of each line, when there are two. */
  names?: string[]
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

/** The points that have the value of a line, with what the circles and the text need. */
function readLine(points: ChartPoint[], line: number) {
  const measured = points.flatMap(({ id, date, values }, index) => {
    const value = values[line]
    const isNear = [points[index - 1], points[index + 1]].some(
      (other) => (other?.values[line] ?? null) !== null,
    )
    return value === null ? [] : [{ id, date, value, isAlone: !isNear }]
  })
  const last = measured.at(-1)
  const circles =
    measured.length > MAX_CIRCLES ? measured.filter((point) => point === last || point.isAlone) : measured
  return { measured, circles }
}

/**
 * One value over time, as a line, or two of the same kind. The horizontal positions are percentages, so it fits any
 * width with texts of the same size. It only draws what the API gave.
 */
export function HistoryChart({ points, names = [], from, to, unit }: HistoryChartProps) {
  const measured = points.filter(({ values }) => values.some((value) => value !== null))
  if (measured.length === 0) {
    return <p className={styles.noData}>{t('chart.empty')}</p>
  }

  const layout = layOut(measured, from, to)
  const x = (day: string) => `${layout.x(day)}%`
  const y = (value: number) => TOP + (layout.y(value) / 100) * (BOTTOM - TOP)
  const dates = [from, fromDayNumber(Math.round((toDayNumber(from) + toDayNumber(to)) / 2)), to]
  const lines = measured[0].values.map((_, line) => readLine(points, line))
  const changes = measured.flatMap((point, index) => {
    const before = measured[index - 1]?.source
    return before !== undefined && before !== point.source ? [{ ...point, before }] : []
  })

  return (
    <figure className={styles.chart}>
      {names.length > 0 && (
        <ul className={styles.legend} aria-hidden="true">
          {names.map((name, line) => (
            <li key={name}>
              <LineSample line={line} />
              {name}
            </li>
          ))}
        </ul>
      )}
      {/* The caption and the list say the same as the drawing. */}
      <div className={styles.plot} aria-hidden="true">
        <svg className={styles.axis}>
          {layout.ticks.map((tick) => (
            <text key={tick} x="100%" y={y(tick)} dy="0.35em" textAnchor="end">
              {tick}
            </text>
          ))}
        </svg>
        <svg className={styles.area}>
          {layout.ticks.map((tick) => (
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
          <ChartLines points={points} layout={layout} y={TOP} height={BOTTOM - TOP} />
          {lines.flatMap(({ circles }, line) =>
            circles.map(({ id, date, value }) => (
              <circle
                key={`${line}-${id}`}
                className={line === 0 ? styles.point : styles.secondPoint}
                cx={x(date)}
                cy={y(value)}
                r={4}
              />
            )),
          )}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        {lines.map((line, index) => (
          <p key={names[index] ?? ''}>
            {names[index] && `${names[index]}: `}
            {describe(line.measured, unit)}
          </p>
        ))}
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

/** The line in words. */
function describe(measured: { date: string; value: number }[], unit: string): string {
  const write = (value: number) => (unit ? `${value}\u00a0${unit}` : String(value))
  const [first, last] = [measured.at(0), measured.at(-1)]
  if (!first || !last) {
    return t('chart.empty')
  }
  return measured.length === 1
    ? t('chart.one', { value: write(first.value), date: formatDate(first.date) })
    : t('chart.many', {
        count: measured.length,
        first: write(first.value),
        firstDate: formatDate(first.date),
        last: write(last.value),
        lastDate: formatDate(last.date),
      })
}
