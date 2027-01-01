import { useState } from 'react'
import { useFetcher } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { useFocusError } from '../components/useFocusError.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import type { Weight } from './types.ts'
import type { weightAction } from './weightRoutes.ts'

type DeleteWeightProps = {
  weight: Weight
  /** The query of the list to go back to. */
  listSearch: string
}

/** Deletes the weight for good, so it asks first. */
export function DeleteWeight({ weight, listSearch }: DeleteWeightProps) {
  const fetcher = useFetcher<typeof weightAction>()
  const deleting = fetcher.state !== 'idle'
  const result = fetcher.data
  const formRef = useFocusError(result, deleting)
  const [asking, setAsking] = useState(false)

  function handleConfirm() {
    setAsking(false)
    formRef.current?.requestSubmit()
  }

  return (
    <section className={page.card}>
      <h2>{t('weight.delete')}</h2>
      <fetcher.Form method="delete" ref={formRef} className={page.form}>
        <input type="hidden" name="listSearch" value={listSearch} />
        {!deleting && result?.status === 'error' && <ErrorMessage error={result.error} />}
        <button type="button" className="danger" disabled={deleting} onClick={() => setAsking(true)}>
          <Icon name="trash" />
          {t(deleting ? 'weight.deleting' : 'weight.delete')}
        </button>
      </fetcher.Form>
      {asking && (
        <ConfirmDialog
          title={t('weight.delete.title', { date: formatDate(weight.date) })}
          text={t(weight.composition ? 'weight.delete.composition' : 'weight.delete.text')}
          cancelLabel={t('weight.delete.cancel')}
          onCancel={() => setAsking(false)}
          confirmLabel={t('weight.delete')}
          onConfirm={handleConfirm}
          danger
        />
      )}
    </section>
  )
}
