import { Link, useLoaderData, useSearchParams } from 'react-router'
import { HistoryChart } from '../charts/HistoryChart.tsx'
import { RangeLinks } from '../charts/RangeLinks.tsx'
import { ValueChooser } from '../charts/ValueChooser.tsx'
import { Icon } from '../components/Icon.tsx'
import { listState } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t, type MessageKey } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { WeightForm } from '../weights/WeightForm.tsx'
import type { machinesLoader } from './machineRoutes.ts'
import { NoMachines } from './NoMachines.tsx'
import { COMPOSITION_FIELDS, type Composition } from './types.ts'
import { formatValue, fullLabel, historyValue, unitOf } from './values.ts'

/** What the user has just done, in `?done=`. */
const DONE: Partial<Record<string, MessageKey>> = {
  removed: 'machine.done.removed',
  deleted: 'weight.done.deleted',
}

/** The machines' results: the chart and the list of one value at a time. */
export function MachinesPage() {
  const { list, chart, from, to, machines, mine, today } = useLoaderData<typeof machinesLoader>()
  const [params] = useSearchParams()
  const done = DONE[params.get('done') ?? '']
  const canAdd = mine.length > 0
  const isEmpty = list.page.totalElements === 0

  const value = COMPOSITION_FIELDS.find((field) => field === params.get('value')) ?? COMPOSITION_FIELDS[0]
  const read = (composition: Composition | null) => composition && historyValue(composition, value)
  // Only the values that some result has, and the chosen one.
  const shown = [...chart, ...list.content]
  const options = COMPOSITION_FIELDS.filter(
    (field) =>
      field === value ||
      field === COMPOSITION_FIELDS[0] ||
      shown.some(({ composition }) => composition && historyValue(composition, field) !== null),
  ).map((field) => ({ value: field, label: fullLabel(field) }))

  return (
    <>
      <title>{pageTitle(t('machine.title'))}</title>
      <div className={page.titleRow}>
        <h1>{t('machine.title')}</h1>
        {canAdd && !isEmpty && (
          <Link to="/body/machines/new" state={listState(params)} className="button primary">
            <Icon name="plus" />
            {t('machine.new')}
          </Link>
        )}
      </div>
      {done && <SavedMessage text={t(done)} />}
      {isEmpty ? (
        <section className={page.card}>
          <h2>{t(canAdd ? 'machine.first' : 'machine.empty')}</h2>
          {canAdd ? (
            <WeightForm weight={null} today={today} machines={machines} mine={mine} />
          ) : (
            <NoMachines />
          )}
        </section>
      ) : (
        <>
          <section className={page.card}>
            <h2>{t('chart.title')}</h2>
            <ValueChooser options={options} value={value} />
            <RangeLinks />
            <HistoryChart
              points={chart.map(({ id, date, composition }) => ({
                id,
                date,
                value: read(composition),
                source: composition ? t(`machine.${composition.machine}`) : undefined,
              }))}
              from={from}
              to={to}
              unit={unitOf(value)}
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
                  <th scope="col">{fullLabel(value)}</th>
                </tr>
              </thead>
              <tbody>
                {list.content.map(({ id, date, composition }) => (
                  <tr key={id}>
                    <td>
                      <Link to={`/body/machines/${id}`} state={listState(params)}>
                        {formatDate(date)}
                      </Link>
                    </td>
                    <td className={table.text}>{composition && t(`machine.${composition.machine}`)}</td>
                    <td>{formatValue(read(composition), unitOf(value))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={list.page} listId="results" />
          </section>
        </>
      )}
    </>
  )
}
