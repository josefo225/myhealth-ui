import { Link } from 'react-router'
import { t } from '../i18n/t.ts'

/** Instead of the form of a new session, for who has no method in the profile. */
export function NoMethods() {
  return (
    <>
      <p>{t('skinfold.none')}</p>
      <Link to="/more/profile" className="button">
        {t('skinfold.choose')}
      </Link>
    </>
  )
}
