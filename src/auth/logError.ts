/**
 * Logs what failed with the error's message only, never the error itself: oidc-client-ts's
 * ErrorResponse carries the request it sent, with the login code or the refresh token.
 */
export function logError(what: string, error: unknown) {
  console.error(what, error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error')
}
