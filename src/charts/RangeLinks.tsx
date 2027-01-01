import { Link, useSearchParams } from 'react-router'
import { withParams } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import styles from './RangeLinks.module.css'

const RANGES = [
  { range: null, label: 'chart.months' },
  { range: 'year', label: 'chart.year' },
] as const

/** The time a chart shows, in `?range=`. */
export function RangeLinks() {
  const [params] = useSearchParams()
  const current = params.get('range') === 'year' ? 'year' : null
  return (
    <nav aria-label={t('chart.range')} className={styles.ranges}>
      {RANGES.map(({ range, label }) => (
        <Link
          key={label}
          to={{ search: withParams(params, { done: null, range }) }}
          className="button"
          preventScrollReset
          aria-current={range === current ? 'true' : undefined}
        >
          {t(label)}
        </Link>
      ))}
    </nav>
  )
}
