import { useLoaderData } from 'react-router'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { homeLoader } from './homeLoader.ts'

export function HomePage() {
  const user = useAuthUser()
  const { hasProfile } = useLoaderData<typeof homeLoader>()

  return (
    <>
      <title>{pageTitle(t('nav.today'))}</title>
      <h1>{t('nav.today')}</h1>
      <p>{user?.profile.name ?? user?.profile.email}</p>
      <p>{t(hasProfile ? 'home.profile.ready' : 'home.profile.missing')}</p>
    </>
  )
}
