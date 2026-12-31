import { t } from '../i18n/t.ts'
import { MessagePage } from '../layout/MessagePage.tsx'
import { OpenAgainButton } from '../components/OpenAgainButton.tsx'

/** Shown when the session ended while the app was open (e.g. the token renewal failed). */
export function LoggedOutPage() {
  return (
    <MessagePage title={t('auth.loggedOut.title')} actions={<OpenAgainButton text={t('auth.login')} />}>
      <p>{t('auth.loggedOut.text')}</p>
    </MessagePage>
  )
}
