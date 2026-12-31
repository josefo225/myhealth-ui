import type { User } from 'oidc-client-ts'
import { t } from '../i18n/t.ts'
import { MessagePage } from '../layout/MessagePage.tsx'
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
    <MessagePage title={t('auth.noAccess.title')} actions={<LogoutButton />}>
      <p>{t('auth.noAccess.text', { email: user.profile.email ?? user.profile.sub })}</p>
    </MessagePage>
  )
}
