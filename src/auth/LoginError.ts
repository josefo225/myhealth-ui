/**
 * The login could not start (gatekeeper can't be reached): ErrorPage shows "login failed". It keeps only
 * the text of the original error, which can carry tokens (see logError).
 */
export class LoginError extends Error {
  constructor(error: unknown) {
    super(error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error')
    this.name = 'LoginError'
  }
}
