import type { ApiError, ApiFieldError } from '../api/ApiError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'

/** The field of the error codes that are about one field, but come without it: `{ 'profile.age': 'birthDate' }`. */
export type CodeFields = Partial<Record<string, string>>

/** The errors to show next to each field. */
export function readFieldErrors(
  error: ApiError | undefined,
  codeFields: CodeFields,
): Partial<Record<string, ApiFieldError>> {
  const field = error && codeFields[error.code]
  return field
    ? { [field]: { code: error.code, message: error.detail ?? '', args: error.args } }
    : (error?.fieldErrors ?? {})
}

/** The message of the whole form. After a conflict, the page has just loaded the latest data. */
export function formErrorText(error: ApiError, codeFields: CodeFields, changed: boolean): string {
  if (codeFields[error.code]) {
    // The reason is next to its field.
    return t('api.request.validation')
  }
  if (error.status === 409) {
    return conflictText(error, changed)
  }
  return translateError(error)
}

/** `changed` is false when the latest data is what the user typed: an earlier try did save it. */
export function conflictText(error: ApiError, changed: boolean): string {
  return changed ? `${translateError(error)} ${t('form.conflict')}` : t('form.alreadySaved')
}
