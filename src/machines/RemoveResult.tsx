import { AskFirst } from '../components/AskFirst.tsx'
import { t } from '../i18n/t.ts'
import type { Weight } from '../weights/types.ts'

type RemoveResultProps = {
  weight: Weight
  /** The query of the list to go back to. */
  listSearch: string
}

/** Removes the machine's values for good, and keeps the weight. */
export function RemoveResult({ weight, listSearch }: RemoveResultProps) {
  return (
    <AskFirst
      method="put"
      label={t('machine.remove')}
      busyLabel={t('machine.removing')}
      title={t('machine.remove.title')}
      text={t('machine.remove.text', { kilos: weight.kilos })}
      cancelLabel={t('weight.delete.cancel')}
    >
      <input type="hidden" name="loaded" value={JSON.stringify(weight)} />
      <input type="hidden" name="listSearch" value={listSearch} />
    </AskFirst>
  )
}
