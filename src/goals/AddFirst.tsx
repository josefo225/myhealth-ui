import { Link } from 'react-router'
import { t } from '../i18n/t.ts'
import { MISSING, type MissingCode } from './missing.ts'

/** The way to add what the goal needs first. */
export function AddFirst({ code }: { code: MissingCode }) {
  return (
    <Link to={MISSING[code].to} className="button">
      {t(MISSING[code].label)}
    </Link>
  )
}
