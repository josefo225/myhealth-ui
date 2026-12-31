import type { ShouldRevalidateFunctionArgs } from 'react-router'
import { ApiError } from './ApiError.ts'

/** What an action returns to its form: the saved data, or an error the user can fix. */
export type ActionResult<T> = { status: 'saved'; data: T } | { status: 'error'; error: ApiError }

/** The request got no useful answer: the backend unreachable (0) or an error of the server (5xx). */
const serverFailed = (error: ApiError) => error.status === 0 || error.status >= 500

/**
 * Errors shown in the form, with what the user typed: validation (400), changed elsewhere (409), refused by a
 * rule (422) and a server that failed (try again). Everything else goes to the route's error page.
 */
const isShownInForm = (error: ApiError) => [400, 409, 422].includes(error.status) || serverFailed(error)

/**
 * Runs an action's API call. Every action uses it, so forms get one result shape. After a 409
 * the router reloads the page's data on its own (an action that returns revalidates).
 */
export async function runAction<T>(call: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'saved', data: await call() }
  } catch (error) {
    if (error instanceof ApiError && isShownInForm(error)) {
      return { status: 'error', error }
    }
    throw error
  }
}

/**
 * The `shouldRevalidate` of every page with a form. When the server failed, loading the page's data again would
 * probably fail too, and the error page would replace the form with what the user typed.
 */
export function reloadAfterAction({ actionResult, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  const error: unknown = actionResult?.error
  return defaultShouldRevalidate && !(error instanceof ApiError && serverFailed(error))
}
