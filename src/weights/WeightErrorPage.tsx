import { Link, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

/** A weight that doesn't exist, for example because it was deleted in another tab. */
export function WeightErrorPage() {
  const error = useRouteError()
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
        <Link to="/body" className="button primary">
          {t('weight.back')}
        </Link>
      </p>
    </>
  )
}
