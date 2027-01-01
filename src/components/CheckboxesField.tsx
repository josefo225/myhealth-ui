import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import styles from './Field.module.css'
import { FieldError } from './FieldError.tsx'

type CheckboxesFieldProps = {
  name: string
  label: string
  hint?: string
  options: { value: string; label: string; example?: string }[]
  /** The chosen options, which can be none. */
  values: string[]
  /** Gets them in the order of the options. */
  onChange: (values: string[]) => void
  error: ApiFieldError | undefined
}

/** A question of a form with any number of answers. */
export function CheckboxesField({
  name,
  label,
  hint,
  options,
  values,
  onChange,
  error,
}: CheckboxesFieldProps) {
  const id = useId()

  function toggle(value: string) {
    onChange(options.map((option) => option.value).filter((one) => (one === value) !== values.includes(one)))
  }

  return (
    <fieldset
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
            type="checkbox"
            name={name}
            value={option.value}
            checked={values.includes(option.value)}
            onChange={() => toggle(option.value)}
            aria-invalid={error ? true : undefined}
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
