import { useId, useState, type SyntheticEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import field from '../components/Field.module.css'
import { Icon } from '../components/Icon.tsx'
import { withParams } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import styles from './FoodSearch.module.css'

/** What the list shows: part of a name, with the button, and only the hidden foods, at once. Both in the address. */
export function FoodSearch() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const id = useId()

  // What the form shows while the list loads. The address can also change without it, as with the back button.
  const [typed, setTyped] = useState(params.get('name') ?? '')
  const [hidden, setHidden] = useState(params.get('active') === 'false')
  const [seen, setSeen] = useState(params)
  if (params.toString() !== seen.toString()) {
    setSeen(params)
    setTyped(params.get('name') ?? '')
    setHidden(params.get('active') === 'false')
  }

  function search(onlyHidden: boolean) {
    void navigate({
      search: withParams(params, {
        name: typed.trim() || null,
        active: onlyHidden ? 'false' : null,
        page: null,
      }),
    })
  }

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    search(hidden)
  }

  return (
    <search aria-label={t('food.search.label')}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div>
          <label htmlFor={id} className={field.label}>
            {t('food.search.name')}
          </label>
          <div className={styles.row}>
            <input
              id={id}
              type="search"
              name="name"
              autoComplete="off"
              enterKeyHint="search"
              maxLength={200}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
            <button type="submit">
              <Icon name="search" />
              {t('food.search.button')}
            </button>
          </div>
        </div>
        <label className={field.option}>
          <input
            type="checkbox"
            name="active"
            value="false"
            checked={hidden}
            onChange={(event) => {
              setHidden(event.target.checked)
              search(event.target.checked)
            }}
          />
          {t('food.search.hidden')}
        </label>
      </form>
    </search>
  )
}
