import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { logError } from '../auth/logError.ts'
import { LoginError } from '../auth/LoginError.ts'
import { LoginFailedPage } from '../auth/LoginFailedPage.tsx'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { OpenAgainButton } from '../components/OpenAgainButton.tsx'
import { t } from '../i18n/t.ts'
import { MessagePage } from './MessagePage.tsx'

/** The errorElement of every page: chooses what to show for an error the page can't handle. */
export function ErrorPage() {
  const error = useRouteError()
  const user = useAuthUser()

  if (error instanceof LoginError) {
    return <LoginFailedPage />
  }
  if (!user) {
    return <LoggedOutPage />
  }
  if (error instanceof ApiError && error.status === 403) {
    return <NoAccessPage user={user} />
  }
  return <PageFailed error={error} />
}

/** Only the user tries again, never the app by itself. Logging out works without the backend. */
function PageFailed({ error }: { error: unknown }) {
  useEffect(() => {
    logError('The page failed', error)
  }, [error])

  return (
    <MessagePage
      title={t('error.title')}
      actions={
        <>
          <OpenAgainButton text={t('error.tryAgain')} />
          <LogoutButton />
        </>
      }
    >
      {error instanceof ApiError ? <ErrorMessage error={error} /> : <p role="alert">{t('error.page')}</p>}
    </MessagePage>
  )
}
