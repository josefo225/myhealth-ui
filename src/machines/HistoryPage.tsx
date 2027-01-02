import { Link, useLoaderData, useSearchParams } from 'react-router'
import { HistoryChart } from '../charts/HistoryChart.tsx'
import { RangeLinks } from '../charts/RangeLinks.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { listState, withParams } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { DONE } from './done.ts'
import styles from './HistoryPage.module.css'
import type { historyLoader } from './machineRoutes.ts'
import { linesOf, readUnit, type Measure } from './measures.ts'
import { UnitLinks } from './UnitLinks.tsx'
import { formatValue, labelWithUnit, unitOf } from './values.ts'

/** One value of the machines over time, or the lean mass and the fat of a part: its chart, and every result. */
export function HistoryPage({ measure }: { measure: Measure }) {
  const { list, chart, from, to } = useLoaderData<typeof historyLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const title = t(measure.name)
  const lines = linesOf(measure, readUnit(params))

  return (
    <>
      <title>{pageTitle(title, t('machine.title'))}</title>
      <BackLink
        to={`/body/machines${withParams(params, { done: null, page: null })}`}
        label={t('machine.back')}
      />
      <h1>{title}</h1>
      {done && <SavedMessage text={t(done)} />}
      <section className={page.card}>
        <h2>{t('chart.title')}</h2>
        <div className={styles.choices}>
          <RangeLinks start="year" />
          {'percent' in measure && <UnitLinks amount={unitOf(measure.amount)} />}
        </div>
        <HistoryChart
          points={chart.map(({ id, date, composition }) => ({
            id,
            date,
            values: lines.map(({ read }) => read(composition)),
            source: t(`machine.${composition.machine}`),
          }))}
          names={lines.length > 1 ? lines.map(({ name }) => name) : undefined}
          from={from}
          to={to}
          unit={lines[0].unit}
        />
      </section>
      <section className={page.card}>
        <h2 id="results">{t('machine.list.title')}</h2>
        <p>{t('machine.list.hint')}</p>
        <table className={table.table} aria-labelledby="results">
          <thead>
            <tr>
              <th scope="col">{t('weight.date')}</th>
              <th scope="col" className={table.text}>
                {t('machine.machine')}
              </th>
              {lines.map(({ name, unit }) => (
                <th key={name} scope="col">
                  {labelWithUnit(name, unit)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.content.map(({ id, date, composition }) => (
              <tr key={id}>
                <td>
                  <Link to={`/body/machines/${id}`} state={listState(params, { from: measure.key })}>
                    {formatDate(date)}
                  </Link>
                </td>
                <td className={table.text}>{t(`machine.${composition.machine}`)}</td>
                {lines.map(({ name, unit, read }) => (
                  <td key={name}>{formatValue(read(composition), unit)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={list.page} listId="results" />
      </section>
    </>
  )
}
