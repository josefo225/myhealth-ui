import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { LoginButton } from './LoginButton.tsx'

/** Shown when the session ended while the app was open (e.g. the token renewal failed). */
export function LoggedOutPage() {
  return (
    <main>
      <title>{pageTitle(t('auth.loggedOut.title'))}</title>
      <h1>{t('auth.loggedOut.title')}</h1>
      <p>{t('auth.loggedOut.text')}</p>
      <LoginButton text={t('auth.login')} />
    </main>
  )
}
