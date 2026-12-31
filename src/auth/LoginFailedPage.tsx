import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { t } from '../i18n/t.ts'
import { MessagePage } from '../layout/MessagePage.tsx'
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
    <MessagePage title={t('auth.loginFailed.title')} actions={<OpenAgainButton text={t('error.tryAgain')} />}>
      <p>{t('auth.loginFailed.text')}</p>
    </MessagePage>
  )
}
