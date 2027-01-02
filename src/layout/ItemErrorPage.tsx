import { Link, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import page from '../components/Page.module.css'
import { pageTitle } from './pageTitle.ts'

type ItemErrorPageProps = {
  title: string
  /** The list to go back to. */
  back: { to: string; label: string }
}

/** One thing of a list that doesn't exist, for example because it was deleted in another tab. */
export function ItemErrorPage({ title, back }: ItemErrorPageProps) {
  const error = useRouteError()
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
          {back.label}
        </Link>
      </p>
    </>
  )
}
