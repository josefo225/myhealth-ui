import { useAuthUser } from '../auth/useAuthUser.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

export function HomePage() {
  const user = useAuthUser()

  return (
    <>
      <title>{pageTitle(t('nav.today'))}</title>
      <h1>{t('nav.today')}</h1>
      <p>{user?.profile.name ?? user?.profile.email}</p>
      <p>{t('home.profile.ready')}</p>
    </>
  )
}
