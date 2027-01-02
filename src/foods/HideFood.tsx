import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import page from '../components/Page.module.css'
import { useFocusError } from '../components/useFocusError.ts'
import { t } from '../i18n/t.ts'
import type { foodAction } from './foodRoutes.ts'
import type { Food } from './types.ts'

type HideFoodProps = {
  food: Food
  /** The query of the list to go back to. */
  listSearch: string
}

/** Hides the food or shows it again: foods are never deleted. It doesn't ask first, because it can be undone. */
export function HideFood({ food, listSearch }: HideFoodProps) {
  const fetcher = useFetcher<typeof foodAction>()
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data
  const formRef = useFocusError(result, busy)
  const label = t(food.active ? 'food.hide' : 'food.show')

  return (
    <section className={page.card}>
      <h2>{label}</h2>
      <p>{t(food.active ? 'food.hide.text' : 'food.show.text')}</p>
      <fetcher.Form method="patch" ref={formRef} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(food)} />
        <input type="hidden" name="listSearch" value={listSearch} />
        {!busy && result?.status === 'error' && <ErrorMessage error={result.error} />}
        <button type="submit" disabled={busy}>
          {busy ? t('form.saving') : label}
        </button>
      </fetcher.Form>
    </section>
  )
}
