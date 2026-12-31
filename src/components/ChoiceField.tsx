import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import styles from './Field.module.css'
import { FieldError } from './FieldError.tsx'

type ChoiceFieldProps = {
  name: string
  label: string
  hint?: string
  options: { value: string; label: string; example?: string }[]
  /** The chosen option; '' for none yet. */
  value: string
  onChange: (value: string) => void
  error: ApiFieldError | undefined
}

/** A choice of a form, with all its options visible. */
export function ChoiceField({ name, label, hint, options, value, onChange, error }: ChoiceFieldProps) {
  const id = useId()
  return (
    <fieldset
      role="radiogroup"
      aria-invalid={error ? true : undefined}
      className={styles.field}
      aria-describedby={`${hint ? `${id}-hint` : ''} ${error ? `${id}-error` : ''}`.trim() || undefined}
    >
      <legend className={styles.label}>{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            required
          />
          <span>
            {option.label}
            {option.example && <span className={styles.example}>{option.example}</span>}
          </span>
        </label>
      ))}
      <FieldError id={`${id}-error`} error={error} />
    </fieldset>
  )
}
