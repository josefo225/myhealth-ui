import { Link, NavLink, Outlet, ScrollRestoration, useNavigation } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { hasUserRole } from '../auth/userManager.ts'
import { Icon, type IconName } from '../components/Icon.tsx'
import { t, type MessageKey } from '../i18n/t.ts'
import styles from './AppLayout.module.css'
import { Brand } from './Brand.tsx'
import { Loading } from './Loading.tsx'

/** The app's sections, in the navigation's order. Each one is added with its first page (see CLAUDE.md). */
const SECTIONS: { to: string; icon: IconName; label: MessageKey }[] = [
  { to: '/', icon: 'home', label: 'nav.today' },
  { to: '/foods', icon: 'foods', label: 'nav.foods' },
  { to: '/body', icon: 'body', label: 'nav.body' },
  { to: '/more', icon: 'more', label: 'nav.more' },
]

/** The frame of every page that needs a logged-in user with the role USER. */
export function AppLayout() {
  const user = useAuthUser()
  const navigation = useNavigation()

  if (!user) {
    return <LoggedOutPage />
  }
  if (!hasUserRole(user)) {
    return <NoAccessPage user={user} />
  }

  return (
    <>
      <a href="#main" className={styles.skipLink}>
        {t('nav.skip')}
      </a>
      <header className={styles.header}>
        <Link to="/" className={styles.home}>
          <Brand />
        </Link>
        <nav aria-label={t('nav.label')} className={styles.nav}>
          {SECTIONS.map(({ to, icon, label }) => (
            // Today is current only on itself, not on every page below "/".
            <NavLink key={to} to={to} end={to === '/'} className={styles.section}>
              <Icon name={icon} size={24} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
      </header>
      {/* Announced by screen readers; the current page stays visible while the next one loads. */}
      <output className={styles.loading}>{navigation.state === 'loading' && <Loading />}</output>
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      {/* A new page opens at its top, and the back button where it was. */}
      <ScrollRestoration />
    </>
  )
}
