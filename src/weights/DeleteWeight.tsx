import { AskFirst } from '../components/AskFirst.tsx'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import type { Weight } from './types.ts'

type DeleteWeightProps = {
  weight: Weight
  /** The query of the list to go back to. */
  listSearch: string
}

/** Deletes the weight for good, with the machine's values. */
export function DeleteWeight({ weight, listSearch }: DeleteWeightProps) {
  return (
    <AskFirst
      method="delete"
      label={t('weight.delete')}
      busyLabel={t('weight.deleting')}
      title={t('weight.delete.title', { date: formatDate(weight.date) })}
      text={t(weight.composition ? 'weight.delete.composition' : 'weight.delete.text')}
      cancelLabel={t('weight.delete.cancel')}
    >
      <input type="hidden" name="loaded" value={JSON.stringify(weight)} />
      <input type="hidden" name="listSearch" value={listSearch} />
    </AskFirst>
  )
}
