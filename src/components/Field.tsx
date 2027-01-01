import { useId, type ComponentProps, type ReactNode } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import styles from './Field.module.css'
import { FieldError } from './FieldError.tsx'

type FieldProps = Omit<ComponentProps<'input'>, 'id' | 'className'> & {
  name: string
  label: string
  hint?: string
  error: ApiFieldError | undefined
  /** What the user can do about the error, below it. */
  children?: ReactNode
}

/** One input of a form with its label, its hint and the API's error. */
export function Field({ label, hint, error, children, ...input }: FieldProps) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <input
        {...input}
        id={id}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${hint ? `${id}-hint` : ''} ${error ? `${id}-error` : ''}`.trim() || undefined}
      />
      <FieldError id={`${id}-error`} error={error} />
      {children && <div className={styles.action}>{children}</div>}
    </div>
  )
}
