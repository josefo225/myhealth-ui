import { Icon } from '../components/Icon.tsx'
import { t } from '../i18n/t.ts'
import styles from './Brand.module.css'

/** The app's logo and name. */
export function Brand() {
  return (
    <span className={styles.brand} translate="no">
      <Icon name="logo" size={24} />
      {t('app.name')}
    </span>
  )
}
