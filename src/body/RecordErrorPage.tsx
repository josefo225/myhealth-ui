import { Link, useLocation, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { sectionOf, wayBack } from './sections.ts'

/** A record that doesn't exist, for example because it was deleted in another tab. */
export function RecordErrorPage() {
  const error = useRouteError()
  const location = useLocation()
  const title = t(sectionOf(location.pathname).notFound)
  const back = wayBack(location.pathname, listSearchFrom(location))
  if (!(error instanceof ApiError && error.status === 404)) {
    // The error page of the whole app shows it.
    throw error
  }
  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>
      <ErrorMessage error={error} />
      <p className={page.afterMessage}>
        <Link to={back.to} className="button primary">
          {t(back.label)}
        </Link>
      </p>
    </>
  )
}
