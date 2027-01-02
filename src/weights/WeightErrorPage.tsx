import { Link, useLocation, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { wayBack } from '../body/sections.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

/** A weight that doesn't exist, for example because it was deleted in another tab. */
export function WeightErrorPage() {
  const error = useRouteError()
  const location = useLocation()
  const back = wayBack(location.pathname, listSearchFrom(location))
  if (!(error instanceof ApiError && error.status === 404)) {
    // The error page of the whole app shows it.
    throw error
  }
  return (
    <>
      <title>{pageTitle(t('weight.notFound'))}</title>
      <h1>{t('weight.notFound')}</h1>
      <ErrorMessage error={error} />
      <p className={page.afterMessage}>
        <Link to={back.to} className="button primary">
          {t(back.label)}
        </Link>
      </p>
    </>
  )
}
