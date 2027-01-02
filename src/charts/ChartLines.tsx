import { linePath, type ChartPoint, type layOut } from './chartLayout.ts'
import styles from './ChartLines.module.css'

/** A chart has one line, or two. */
const STYLES = [styles.solid, styles.dashed]

type ChartLinesProps = {
  points: ChartPoint[]
  layout: ReturnType<typeof layOut>
  /** Its place inside a bigger drawing; the whole box without them. */
  y?: number
  height?: number
}

/** The lines of a chart, as wide as their box. */
export function ChartLines({ points, layout, y, height }: ChartLinesProps) {
  return (
    <svg
      className={styles.drawing}
      width="100%"
      y={y}
      height={height ?? '100%'}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {STYLES.slice(0, points[0].values.length).map((style, line) => (
        <path key={style} className={style} d={linePath(points, line, layout)} />
      ))}
    </svg>
  )
}

/** How a line looks, next to its name. */
export function LineSample({ line }: { line: number }) {
  return (
    <svg className={styles.sample} aria-hidden="true">
      <line className={STYLES[line]} x1="1" x2="17" y1="4" y2="4" />
    </svg>
  )
}
