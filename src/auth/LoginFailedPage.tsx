import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { logError } from './logError.ts'
import { OpenAgainButton } from '../components/OpenAgainButton.tsx'

/**
 * The errorElement of the login: gatekeeper can't be reached, or the callback failed. Only the user
 * tries again, never the app by itself, so a failing login can't loop.
 */
export function LoginFailedPage() {
  const error = useRouteError()

  useEffect(() => {
    logError('Login failed', error)
  }, [error])

  return (
    <main>
      <title>{pageTitle(t('auth.loginFailed.title'))}</title>
      <h1>{t('auth.loginFailed.title')}</h1>
      <p>{t('auth.loginFailed.text')}</p>
      <OpenAgainButton text={t('error.tryAgain')} />
    </main>
  )
}
