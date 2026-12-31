import { LogoutButton } from '../auth/LogoutButton.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ThemeToggle } from '../layout/ThemeToggle.tsx'
import styles from './MorePage.module.css'

/** The theme and the user's account. */
export function MorePage() {
  const user = useAuthUser()

  return (
    <>
      <title>{pageTitle(t('nav.more'))}</title>
      <h1>{t('nav.more')}</h1>
      <section className={styles.card}>
        <h2>{t('more.theme')}</h2>
        <ThemeToggle />
      </section>
      <section className={styles.card}>
        <h2>{t('more.account')}</h2>
        <dl className={styles.details}>
          <dt>{t('more.name')}</dt>
          <dd>{user?.profile.name}</dd>
          <dt>{t('more.email')}</dt>
          <dd>{user?.profile.email}</dd>
        </dl>
        <LogoutButton />
      </section>
    </>
  )
}
