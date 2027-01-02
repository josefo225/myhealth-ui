import { NavLink, Outlet, useLoaderData } from 'react-router'
import { t } from '../i18n/t.ts'
import type { bodyLoader } from './bodyLoader.ts'
import styles from './BodyTabs.module.css'

/** The lists of Body, each one in a tab. Who only uses the weight sees no tabs. */
export function BodyTabs() {
  const { machines, skinfolds, tapeMeasures } = useLoaderData<typeof bodyLoader>()
  const tabs = [
    { to: '/body', label: t('weight.title') },
    ...(machines ? [{ to: '/body/machines', label: t('machine.title') }] : []),
    ...(skinfolds ? [{ to: '/body/skinfolds', label: t('skinfold.title') }] : []),
    ...(tapeMeasures ? [{ to: '/body/tape-measures', label: t('tape.title') }] : []),
  ]

  return (
    <>
      {tabs.length > 1 && (
        <nav aria-label={t('nav.body')} className={styles.tabs}>
          {tabs.map(({ to, label }) => (
            <NavLink key={to} to={to} end className={styles.tab}>
              {label}
            </NavLink>
          ))}
        </nav>
      )}
      <Outlet />
    </>
  )
}
