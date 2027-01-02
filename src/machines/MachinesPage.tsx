import { Link, useLoaderData, useSearchParams } from 'react-router'
import styles from '../charts/CardsPage.module.css'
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
import { WeightForm } from '../weights/WeightForm.tsx'
import { DONE } from './done.ts'
import type { machinesLoader } from './machineRoutes.ts'
import { historyPath, linesOf, PART_MEASURES, WHOLE_BODY_MEASURES, type Measure } from './measures.ts'
import { NoMachines } from './NoMachines.tsx'

/** What the machines measured: a card with a small chart for each value. */
export function MachinesPage() {
  const { records, chart, from, to, machines, mine, today } = useLoaderData<typeof machinesLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const canAdd = mine.length > 0
  const last = records.at(0)
  /** Only the ones that some result has. */
  const cardsOf = (measures: Measure[]) =>
    measures
      .map((measure) => ({
        key: measure.key,
        title: t(measure.name),
        href: historyPath(measure),
        lines: linesOf(measure, readUnit(params)),
      }))
      .filter(({ lines }) => records.some((record) => lines.some(({ read }) => read(record) !== null)))
  const parts = cardsOf(PART_MEASURES)

  return (
    <>
      <title>{pageTitle(t('machine.title'))}</title>
      <div className={page.titleRow}>
        <h1>{t('machine.title')}</h1>
        {canAdd && last && (
          <Link to="/body/machines/new" state={listState(params)} className="button primary">
            <Icon name="plus" />
            {t('machine.new')}
          </Link>
        )}
      </div>
      {done && <SavedMessage text={t(done)} />}
      {last ? (
        <>
          {!canAdd && (
            <div className={page.card}>
              <NoMachines />
            </div>
          )}
          <p>
            <Link to={`/body/machines/${last.id}`} state={listState(params)} className={styles.last}>
              {t('machine.last', {
                date: formatDate(last.date),
                machine: t(`machine.${last.composition.machine}`),
                kilos: last.kilos,
              })}
            </Link>
          </p>
          <RangeLinks start="year" />
          <section className={styles.section}>
            <div className={styles.head}>
              <h2>{t('machine.group.whole')}</h2>
              <UnitLinks amount="kg" />
            </div>
            <ChartCards
              cards={cardsOf(WHOLE_BODY_MEASURES)}
              records={records}
              chart={chart}
              from={from}
              to={to}
            />
          </section>
          {parts.length > 0 && (
            <section className={styles.section}>
              <div className={styles.head}>
                <h2>{t('machine.parts')}</h2>
              </div>
              <ChartCards cards={parts} records={records} chart={chart} from={from} to={to} />
            </section>
          )}
        </>
      ) : (
        <section className={page.card}>
          <h2>{t(canAdd ? 'machine.first' : 'machine.empty')}</h2>
          {canAdd ? (
            <WeightForm weight={null} today={today} machines={machines} mine={mine} />
          ) : (
            <NoMachines />
          )}
        </section>
      )}
    </>
  )
}
