import type { ApiError, ApiFieldError } from '../api/ApiError.ts'
import { en } from './en.ts'
import { formatDate } from './formatDate.ts'
import { t, type MessageKey } from './t.ts'

/** The user's message for an API error, by its code; the backend's English text if unknown. */
export function translateError(error: ApiError): string {
  const key = `api.${error.code}`
  if (isMessageKey(key)) {
    return t(key, toArgs(error.args))
  }
  return error.detail ?? t('api.server.error')
}

/** The message shown next to a field, by the rule that failed. */
export function translateFieldError(error: ApiFieldError): string {
  // The code of the whole request, such as `profile.age`, when it is about this field.
  const key = [`field.${error.code}`, `api.${error.code}`].find(isMessageKey)
  return key ? t(key, toArgs(error.args)) : error.message
}

export function hasErrorMessage(code: string): boolean {
  return isMessageKey(`api.${code}`)
}

export function hasFieldMessage(code: string): boolean {
  return isMessageKey(`field.${code}`)
}

function isMessageKey(key: string): key is MessageKey {
  return Object.hasOwn(en, key)
}

/** Days are shown as the user reads them. */
function toArgs(args: Record<string, unknown>): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(args).map(([name, value]) => [
      name,
      typeof value === 'string'
        ? formatDate(value)
        : typeof value === 'number'
          ? value
          : JSON.stringify(value),
    ]),
  )
}
