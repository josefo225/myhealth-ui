import { Link } from 'react-router'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ThemeToggle } from '../layout/ThemeToggle.tsx'
import { LanguageChoice } from './LanguageChoice.tsx'

/** The profile, the goal, the theme, the language and the user's account. */
export function MorePage() {
  const user = useAuthUser()

  return (
    <>
      <title>{pageTitle(t('nav.more'))}</title>
      <h1>{t('nav.more')}</h1>
      <section className={page.card}>
        <h2>{t('profile.title')}</h2>
        <p>{t('more.profile.text')}</p>
        <Link to="/more/profile" className="button">
          {t('more.profile.open')}
        </Link>
      </section>
      <section className={page.card}>
        <h2>{t('goal.title')}</h2>
        <p>{t('more.goal.text')}</p>
        <Link to="/more/goal" className="button">
          {t('more.goal.open')}
        </Link>
      </section>
      <section className={page.card}>
        <h2>{t('more.theme')}</h2>
        <ThemeToggle />
      </section>
      <section className={page.card}>
        <h2>{t('more.language')}</h2>
        <LanguageChoice />
      </section>
      <section className={page.card}>
        <h2>{t('more.account')}</h2>
        <dl className={page.details}>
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
