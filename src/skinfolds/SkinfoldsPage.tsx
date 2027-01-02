import { Link, useLoaderData, useSearchParams } from 'react-router'
import cards from '../charts/CardsPage.module.css'
import { ChartCards } from '../charts/ChartCards.tsx'
import { RangeLinks } from '../charts/RangeLinks.tsx'
import { readUnit } from '../charts/unit.ts'
import { UnitLinks } from '../charts/UnitLinks.tsx'
import { Icon } from '../components/Icon.tsx'
import { listState } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { DONE } from './done.ts'
import { fatLine } from './methods.ts'
import { NoMethods } from './NoMethods.tsx'
import { SkinfoldForm } from './SkinfoldForm.tsx'
import type { skinfoldsLoader } from './skinfoldRoutes.ts'

/** What the skinfolds say of the body fat: a card with a small chart for each method, never joined. */
export function SkinfoldsPage() {
  const { records, chart, from, to, methods, mine, sex, today } = useLoaderData<typeof skinfoldsLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const canAdd = mine.length > 0
  const last = records.at(0)
  const measured = methods.filter(({ method }) =>
    records.some(({ results }) => results.some((result) => result.method === method)),
  )

  return (
    <>
      <title>{pageTitle(t('skinfold.title'))}</title>
      <div className={page.titleRow}>
        <h1>{t('skinfold.title')}</h1>
        {canAdd && last && (
          <Link to="/body/skinfolds/new" state={listState(params)} className="button primary">
            <Icon name="plus" />
            {t('skinfold.new')}
          </Link>
        )}
      </div>
      {done && <SavedMessage text={t(done)} />}
      {last ? (
        <>
          {!canAdd && (
            <div className={page.card}>
              <NoMethods />
            </div>
          )}
          <p>
            <Link to={`/body/skinfolds/${last.id}`} state={listState(params)} className={cards.last}>
              {t('skinfold.last', { date: formatDate(last.date) })}
            </Link>
          </p>
          {measured.length > 0 ? (
            <>
              <RangeLinks start="year" />
              <section className={cards.section}>
                <div className={cards.head}>
                  <h2>{t('skinfold.fat')}</h2>
                  <UnitLinks amount="kg" />
                </div>
                <ChartCards
                  cards={measured.map(({ method }) => ({
                    key: method,
                    title: t(`skinfold.method.${method}`),
                    href: `/body/skinfolds/history/${method}`,
                    lines: [fatLine(method, readUnit(params))],
                  }))}
                  records={records}
                  chart={chart}
                  from={from}
                  to={to}
                />
              </section>
            </>
          ) : (
            <p>{t('skinfold.noResults')}</p>
          )}
        </>
      ) : (
        <section className={page.card}>
          <h2>{t(canAdd ? 'skinfold.first' : 'skinfold.empty')}</h2>
          {canAdd ? (
            <SkinfoldForm session={null} today={today} methods={methods} mine={mine} sex={sex} />
          ) : (
            <NoMethods />
          )}
        </section>
      )}
    </>
  )
}
