import { useLoaderData } from 'react-router'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ProfileForm } from './ProfileForm.tsx'
import type { profileLoader } from './profileRoute.ts'

/** The user's profile: creates it the first time, edits it afterwards. */
export function ProfilePage() {
  const { profile, machines, methods } = useLoaderData<typeof profileLoader>()
  const title = t(profile ? 'profile.title' : 'profile.create.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>
      {!profile && <p>{t('profile.create.text')}</p>}
      <section className={page.card}>
        <ProfileForm profile={profile} machines={machines} methods={methods} />
      </section>
    </>
  )
}
