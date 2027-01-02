import { useRef } from 'react'
import { flushSync } from 'react-dom'
import type { ApiFieldError } from '../api/ApiError.ts'
import { Field } from '../components/Field.tsx'
import field from '../components/Field.module.css'
import group from '../components/FieldGroup.module.css'
import { FieldGroup } from '../components/FieldGroup.tsx'
import { Icon } from '../components/Icon.tsx'
import { t } from '../i18n/t.ts'
import styles from './PortionFields.module.css'
import type { PortionRow } from './portionRows.ts'
import type { FoodUnit } from './types.ts'

const MAX_PORTIONS = 30

type PortionFieldsProps = {
  rows: PortionRow[]
  onChange: (rows: PortionRow[]) => void
  /** Of the suggested portion. */
  labelAmount: string
  /** Undefined until the user chooses it. */
  unit: FoodUnit | undefined
  errorOf: (row: PortionRow, name: 'name' | 'amount') => ApiFieldError | undefined
}

/** The portions of a food, in their order: to add, change, move and remove. */
export function PortionFields({ rows, onChange, labelAmount, unit, errorOf }: PortionFieldsProps) {
  const listRef = useRef<HTMLUListElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)

  /** What the user writes in the suggested portion makes it theirs: its amount stops following the label. */
  function edit(row: PortionRow, change: Partial<PortionRow>) {
    onChange(
      rows.map((one) => (one === row ? { ...row, amount: row.amount ?? labelAmount, ...change } : one)),
    )
  }

  function add() {
    const id = Math.max(-1, ...rows.map((row) => row.id)) + 1
    // On the screen at once, to move the focus there.
    flushSync(() => onChange([...rows, { id, name: '', amount: '' }]))
    listRef.current?.lastElementChild?.querySelector('input')?.focus()
  }

  function remove(row: PortionRow) {
    flushSync(() => onChange(rows.filter((one) => one !== row)))
    addRef.current?.focus()
  }

  function move(index: number, to: number) {
    const moved = rows.toSpliced(index, 1).toSpliced(to, 0, rows[index])
    flushSync(() => onChange(moved))
    // The same button again, or the other one at an end of the list.
    const [up, down] = listRef.current?.children[to]?.querySelectorAll('button') ?? []
    const same = to < index ? up : down
    const other = to < index ? down : up
    ;(same?.disabled ? other : same)?.focus()
  }

  return (
    <fieldset className={group.group} aria-describedby="portions-hint">
      <legend>{t('food.portions')}</legend>
      <p id="portions-hint" className={field.hint}>
        {t('food.portions.hint')}
      </p>
      <ul ref={listRef} className={styles.list}>
        {rows.map((row, index) => (
          <li key={row.id} className={styles.portion}>
            <FieldGroup label={t('food.portion.number', { number: index + 1 })}>
              <Field
                name={`portions[${index}].name`}
                label={t('food.portion.name')}
                autoComplete="off"
                required
                maxLength={100}
                value={row.name}
                onChange={(event) => edit(row, { name: event.target.value })}
                error={errorOf(row, 'name')}
              />
              <Field
                name={`portions[${index}].amount`}
                label={t(unit ? `food.portion.amount.${unit}` : 'food.portion.amount')}
                inputMode="decimal"
                autoComplete="off"
                required
                pattern="[0-9]+([.,][0-9]+)?"
                title={t('form.number')}
                value={row.amount ?? labelAmount}
                onChange={(event) => edit(row, { amount: event.target.value })}
                error={errorOf(row, 'amount')}
              />
            </FieldGroup>
            <div className={styles.actions}>
              {rows.length > 1 && (
                <>
                  <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>
                    <Icon name="up" />
                    {t('food.portion.up')}
                  </button>
                  <button
                    type="button"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <Icon name="down" />
                    {t('food.portion.down')}
                  </button>
                </>
              )}
              <button type="button" onClick={() => remove(row)}>
                <Icon name="trash" />
                {t('food.portion.remove')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {rows.length < MAX_PORTIONS ? (
        <button ref={addRef} type="button" onClick={add}>
          <Icon name="plus" />
          {t('food.portion.add')}
        </button>
      ) : (
        <p>{t('food.portions.max', { max: MAX_PORTIONS })}</p>
      )}
    </fieldset>
  )
}
