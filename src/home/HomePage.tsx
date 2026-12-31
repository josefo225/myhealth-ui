import { LogoutButton } from '../auth/LogoutButton.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

export function HomePage() {
  const user = useAuthUser()

  return (
    <>
      <title>{pageTitle()}</title>
      <h1>{t('app.name')}</h1>
      <p>{user?.profile.name ?? user?.profile.email}</p>
      <LogoutButton />
    </>
  )
}
