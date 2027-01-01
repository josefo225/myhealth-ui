import { Link, useLocation, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { sectionOf } from '../body/sections.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

/** A weight that doesn't exist, for example because it was deleted in another tab. */
export function WeightErrorPage() {
  const error = useRouteError()
  const { name, list } = sectionOf(useLocation().pathname)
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
        <Link to={list} className="button primary">
          {t(name === 'machines' ? 'machine.back' : 'weight.back')}
        </Link>
      </p>
    </>
  )
}
