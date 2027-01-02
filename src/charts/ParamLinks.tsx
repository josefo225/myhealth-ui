import { Link, useSearchParams } from 'react-router'
import styles from '../components/Choices.module.css'
import { withParams } from '../components/listSearch.ts'

type ParamLinksProps = {
  /** Its name in the address. */
  param: string
  label: string
  options: { value: string; label: string }[]
  current: string
  /** The one that isn't in the address. */
  start: string
}

/** One of a few ways to show the same data, as links that change the address. */
export function ParamLinks({ param, label, options, current, start }: ParamLinksProps) {
  const [params] = useSearchParams()
  return (
    <nav aria-label={label} className={styles.choices}>
      {options.map((option) => (
        <Link
          key={option.value}
          to={{
            search: withParams(params, { done: null, [param]: option.value === start ? null : option.value }),
          }}
          className="button"
          preventScrollReset
          aria-current={option.value === current ? 'true' : undefined}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  )
}
