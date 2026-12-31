import { Link, useSearchParams } from 'react-router'
import type { Page } from '../api/types.ts'
import { t } from '../i18n/t.ts'
import { withParams } from './listSearch.ts'
import styles from './Pagination.module.css'

type PaginationProps = {
  page: Page<unknown>['page']
  /** The id of the list's heading, where the next page opens. */
  listId: string
}

/** "Page 2 of 5" with links to the previous and the next one. Nothing when there is only one. */
export function Pagination({ page, listId }: PaginationProps) {
  const [params] = useSearchParams()
  if (page.totalPages <= 1) {
    return null
  }
  const link = (number: number, text: string) => (
    <Link
      to={{
        search: withParams(params, { done: null, page: number === 0 ? null : String(number) }),
        hash: listId,
      }}
      className="button"
    >
      {text}
    </Link>
  )
  return (
    <nav aria-label={t('pagination.label')} className={styles.pagination}>
      {page.number > 0 && link(page.number - 1, t('pagination.previous'))}
      <span>{t('pagination.status', { page: page.number + 1, pages: page.totalPages })}</span>
      {page.number + 1 < page.totalPages && link(page.number + 1, t('pagination.next'))}
    </nav>
  )
}
