import { t } from '../i18n/t.ts'
import { Icon } from './Icon.tsx'

type SaveButtonProps = {
  /** Whether a value differs from the saved one: without a change there is nothing to save. */
  changed: boolean
  saving: boolean
}

export function SaveButton({ changed, saving }: SaveButtonProps) {
  return (
    <button type="submit" className="primary" disabled={!changed || saving}>
      <Icon name="save" />
      {t(saving ? 'form.saving' : 'form.save')}
    </button>
  )
}
