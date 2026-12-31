import type { ApiError } from '../api/ApiError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'
import styles from './ErrorMessage.module.css'
import { Icon } from './Icon.tsx'

type ErrorMessageProps = {
  error: ApiError
  /** Instead of the message of the error's code. */
  text?: string
}

/** An API error for the user: the translated message and the request id for support. */
export function ErrorMessage({ error, text = translateError(error) }: ErrorMessageProps) {
  return (
    <div role="alert" tabIndex={-1} className={styles.error}>
      <Icon name="alert" size={24} />
      <div>
        <p>{text}</p>
        <p className={styles.requestId}>{t('error.id', { id: error.requestId })}</p>
      </div>
    </div>
  )
}
