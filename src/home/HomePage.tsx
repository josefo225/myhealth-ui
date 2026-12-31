import { useLoaderData } from 'react-router'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { homeLoader } from './homeLoader.ts'

export function HomePage() {
  const user = useAuthUser()
  const { hasProfile } = useLoaderData<typeof homeLoader>()

  return (
    <>
      <title>{pageTitle()}</title>
      <h1>{t('app.name')}</h1>
      <p>{user?.profile.name ?? user?.profile.email}</p>
      <p>{t(hasProfile ? 'home.profile.ready' : 'home.profile.missing')}</p>
      <LogoutButton />
    </>
  )
}
