import { Link } from 'react-router'
import { t } from '../i18n/t.ts'

/** Instead of the form of a new result, for who has no machine in the profile. */
export function NoMachines() {
  return (
    <>
      <p>{t('machine.none')}</p>
      <Link to="/more/profile" className="button">
        {t('machine.choose')}
      </Link>
    </>
  )
}
