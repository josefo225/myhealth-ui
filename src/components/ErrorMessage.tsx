import type { ApiError } from '../api/ApiError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'

type ErrorMessageProps = {
  error: ApiError
}

/** An API error for the user: the translated message and the request id for support. */
export function ErrorMessage({ error }: ErrorMessageProps) {
  return (
    <div role="alert">
      <p>{translateError(error)}</p>
      <p>{t('error.id', { id: error.requestId })}</p>
    </div>
  )
}
