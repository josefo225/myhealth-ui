import type { User } from 'oidc-client-ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { LogoutButton } from './LogoutButton.tsx'

type NoAccessPageProps = {
  user: User
}

/**
 * The logged-in account has no USER role in myhealth: its token says so, or the backend refused a call
 * (403). Never sends the user to log in again: it would loop.
 */
export function NoAccessPage({ user }: NoAccessPageProps) {
  return (
    <main>
      <title>{pageTitle(t('auth.noAccess.title'))}</title>
      <h1>{t('auth.noAccess.title')}</h1>
      <p>{t('auth.noAccess.text', { email: user.profile.email ?? user.profile.sub })}</p>
      <LogoutButton />
    </main>
  )
}
