import { Link, useLoaderData, useSearchParams } from 'react-router'
import { RangeLinks } from '../charts/RangeLinks.tsx'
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
import styles from './MachinesPage.module.css'
import { linesOf, PART_MEASURES, WHOLE_BODY_MEASURES } from './measures.ts'
import { MeasureCards } from './MeasureCards.tsx'
import { NoMachines } from './NoMachines.tsx'
import { UnitLinks } from './UnitLinks.tsx'

/** What the machines measured: a card with a small chart for each value. */
export function MachinesPage() {
  const { results, chart, from, to, machines, mine, today } = useLoaderData<typeof machinesLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const canAdd = mine.length > 0
  const last = results.at(0)
  const cards = { results, chart, from, to }
  const hasParts = PART_MEASURES.flatMap((part) => linesOf(part, 'amount')).some(({ read }) =>
    results.some(({ composition }) => read(composition) !== null),
  )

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
            <MeasureCards measures={WHOLE_BODY_MEASURES} {...cards} />
          </section>
          {hasParts && (
            <section className={styles.section}>
              <div className={styles.head}>
                <h2>{t('machine.parts')}</h2>
              </div>
              <MeasureCards measures={PART_MEASURES} {...cards} />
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
