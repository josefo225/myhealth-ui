import { useId, type ReactNode } from 'react'
import field from './Field.module.css'
import styles from './FieldGroup.module.css'

type FieldGroupProps = {
  label: string
  /** About all its fields. */
  hint?: string
  children: ReactNode
}

/** Short fields of the same kind, in two columns when they fit. */
export function FieldGroup({ label, hint, children }: FieldGroupProps) {
  const id = useId()
  return (
    <fieldset className={styles.group} aria-describedby={hint && id}>
      <legend>{label}</legend>
      {hint && (
        <p id={id} className={field.hint}>
          {hint}
        </p>
      )}
      <div className={styles.fields}>{children}</div>
    </fieldset>
  )
}
