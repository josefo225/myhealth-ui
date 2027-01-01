import { Link, useLoaderData, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { listState, withParams } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t, type MessageKey } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { WeightChart } from './WeightChart.tsx'
import type { weightsLoader } from './weightRoutes.ts'
import styles from './WeightsPage.module.css'

/** What the user has just done, in `?done=`. */
const DONE: Partial<Record<string, MessageKey>> = {
  profile: 'weight.done.profile',
  saved: 'weight.done.saved',
  deleted: 'weight.done.deleted',
}

/** The user's weights: the chart of a range, and the list with all of them. */
export function WeightsPage() {
  const { list, chart, from, to } = useLoaderData<typeof weightsLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const isYear = params.get('range') === 'year'

  return (
    <>
      <title>{pageTitle(t('weight.title'))}</title>
      <div className={styles.titleRow}>
        <h1>{t('weight.title')}</h1>
        <Link to="/body/weights/new" state={listState(params)} className="button primary">
          <Icon name="plus" />
          {t('weight.new')}
        </Link>
      </div>
      {done && <SavedMessage text={t(done)} />}
      {list.page.totalElements === 0 ? (
        <p>{t('weight.empty')}</p>
      ) : (
        <>
          <section className={page.card}>
            <h2>{t('weight.chart.title')}</h2>
            <nav aria-label={t('weight.chart.range')} className={styles.ranges}>
              <Link
                to={{ search: withParams(params, { done: null, range: null }) }}
                className="button"
                preventScrollReset
                aria-current={isYear ? undefined : 'true'}
              >
                {t('weight.chart.months')}
              </Link>
              <Link
                to={{ search: withParams(params, { done: null, range: 'year' }) }}
                className="button"
                preventScrollReset
                aria-current={isYear ? 'true' : undefined}
              >
                {t('weight.chart.year')}
              </Link>
            </nav>
            {chart.length === 0 ? (
              <p className={styles.noData}>{t('weight.chart.empty')}</p>
            ) : (
              <WeightChart weights={chart} from={from} to={to} />
            )}
          </section>
          <section className={page.card}>
            <h2 id="weights">{t('weight.list.title')}</h2>
            <p>{t('weight.list.hint')}</p>
            <table className={table.table} aria-labelledby="weights">
              <thead>
                <tr>
                  <th scope="col">{t('weight.date')}</th>
                  <th scope="col">{t('weight.kilos.short')}</th>
                  <th scope="col">{t('weight.bmi')}</th>
                </tr>
              </thead>
              <tbody>
                {/* Always the same decimals, as the API gives them at most, so the columns line up. */}
                {list.content.map((weight) => (
                  <tr key={weight.id}>
                    <td>
                      <Link to={`/body/weights/${weight.id}`} state={listState(params)}>
                        {formatDate(weight.date)}
                      </Link>
                    </td>
                    <td>{weight.kilos.toFixed(2)}</td>
                    <td>{weight.bmi?.toFixed(1) ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={list.page} listId="weights" />
          </section>
        </>
      )}
    </>
  )
}
