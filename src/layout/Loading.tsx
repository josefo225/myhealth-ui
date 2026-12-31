import { t } from '../i18n/t.ts'
import styles from './Loading.module.css'

/** The loading sign. It appears after a moment, so a fast page doesn't flicker. */
export function Loading() {
  return (
    <span className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      {t('app.loading')}
    </span>
  )
}
