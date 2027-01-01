import { useId } from 'react'
import { useSearchParams } from 'react-router'
import { withParams } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import styles from './ValueChooser.module.css'

type ValueChooserProps = {
  /** The first one is the default: it isn't in the address. */
  options: { value: string; label: string }[]
  value: string
}

/** Which value the chart and the list show, in `?value=`. */
export function ValueChooser({ options, value }: ValueChooserProps) {
  const id = useId()
  const [params, setParams] = useSearchParams()

  function choose(chosen: string) {
    const next = withParams(params, { done: null, value: chosen === options[0].value ? null : chosen })
    setParams(new URLSearchParams(next), { replace: true, preventScrollReset: true })
  }

  return (
    <div className={styles.chooser}>
      <label htmlFor={id}>{t('chart.value')}</label>
      <select id={id} value={value} onChange={(event) => choose(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
