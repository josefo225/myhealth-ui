import { Link } from 'react-router'
import { t } from '../i18n/t.ts'

/** Instead of the form of a new record, for who doesn't use the tape in the profile. */
export function TapeOff() {
  return (
    <>
      <p>{t('tape.off')}</p>
      <Link to="/more/profile" className="button">
        {t('tape.turnOn')}
      </Link>
    </>
  )
}
