import { useSearchParams } from 'react-router'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

export function HomePage() {
  const user = useAuthUser()
  const [searchParams] = useSearchParams()

  return (
    <>
      <title>{pageTitle(t('nav.today'))}</title>
      <h1>{t('nav.today')}</h1>
      {searchParams.has('profileCreated') && <SavedMessage text={t('profile.created')} />}
      <p>{user?.profile.name ?? user?.profile.email}</p>
      <p>{t('home.profile.ready')}</p>
    </>
  )
}
