import { Link, useLoaderData, useSearchParams } from 'react-router'
import cards from '../charts/CardsPage.module.css'
import { ChartCards } from '../charts/ChartCards.tsx'
import { RangeLinks } from '../charts/RangeLinks.tsx'
import { Icon } from '../components/Icon.tsx'
import { listState } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { DONE } from './done.ts'
import { linesOf, TAPE_MEASURES } from './measures.ts'
import { TapeForm } from './TapeForm.tsx'
import { TapeOff } from './TapeOff.tsx'
import type { tapesLoader } from './tapeRoutes.ts'

/** What the tape measured: a card with a small chart for each measure that some record has. */
export function TapesPage() {
  const { records, chart, from, to, canAdd, today } = useLoaderData<typeof tapesLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const last = records.at(0)

  return (
    <>
      <title>{pageTitle(t('tape.title'))}</title>
      <div className={page.titleRow}>
        <h1>{t('tape.title')}</h1>
        {canAdd && last && (
          <Link to="/body/tape-measures/new" state={listState(params)} className="button primary">
            <Icon name="plus" />
            {t('tape.new')}
          </Link>
        )}
      </div>
      {done && <SavedMessage text={t(done)} />}
      {last ? (
        <>
          {!canAdd && (
            <div className={page.card}>
              <TapeOff />
            </div>
          )}
          <p>
            <Link to={`/body/tape-measures/${last.id}`} state={listState(params)} className={cards.last}>
              {t('tape.last', { date: formatDate(last.date) })}
            </Link>
          </p>
          <RangeLinks start="year" />
          <div className={cards.section}>
            <ChartCards
              cards={TAPE_MEASURES.map((measure) => ({
                key: measure.key,
                title: t(`tape.${measure.key}`),
                href: `/body/tape-measures/history/${measure.key}`,
                lines: linesOf(measure),
              })).filter(({ lines }) =>
                records.some((record) => lines.some(({ read }) => read(record) !== null)),
              )}
              records={records}
              chart={chart}
              from={from}
              to={to}
            />
          </div>
        </>
      ) : (
        <section className={page.card}>
          <h2>{t(canAdd ? 'tape.first' : 'tape.empty')}</h2>
          {canAdd ? <TapeForm record={null} today={today} /> : <TapeOff />}
        </section>
      )}
    </>
  )
}
