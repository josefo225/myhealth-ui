import { Link, useSearchParams } from 'react-router'
import type { Page } from '../api/types.ts'
import { BackLink } from '../components/BackLink.tsx'
import { listState, withParams } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t, type MessageKey } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { HistoryChart } from './HistoryChart.tsx'
import { RangeLinks } from './RangeLinks.tsx'
import { UnitLinks } from './UnitLinks.tsx'
import { formatValue, labelWithUnit, type ValueLine } from './valueText.ts'
import styles from './ValueHistory.module.css'

type ValueHistoryProps<Item> = {
  title: string
  /** The page with the cards, whose address is also the one of each record. */
  section: { title: string; path: string; backLabel: string }
  /** The `from` of the records opened from here, for their way back. */
  from: string
  list: { title: string; hint: string }
  history: { list: Page<Item>; chart: Item[]; from: string; to: string }
  lines: ValueLine<Item>[]
  /** What gave each record, in its own column. The chart marks where it changes. */
  source?: { label: string; read: (item: Item) => string }
  /** The unit to change to from the percentage, when there is one. */
  amount?: string
  done: MessageKey | undefined
}

/** One card over time, opened from it: its big chart, and every record. */
export function ValueHistory<Item extends { id: number; date: string }>({
  title,
  section,
  from: key,
  list,
  history,
  lines,
  source,
  amount,
  done,
}: ValueHistoryProps<Item>) {
  const [params] = useSearchParams()

  return (
    <>
      <title>{pageTitle(title, section.title)}</title>
      <BackLink
        to={section.path + withParams(params, { done: null, page: null })}
        label={section.backLabel}
      />
      <h1>{title}</h1>
      {done && <SavedMessage text={t(done)} />}
      <section className={page.card}>
        <h2>{t('chart.title')}</h2>
        <div className={styles.choices}>
          <RangeLinks start="year" />
          {amount !== undefined && <UnitLinks amount={amount} />}
        </div>
        <HistoryChart
          points={history.chart.map((record) => ({
            id: record.id,
            date: record.date,
            values: lines.map(({ read }) => read(record)),
            source: source?.read(record),
          }))}
          names={lines.length > 1 ? lines.map(({ name }) => name) : undefined}
          from={history.from}
          to={history.to}
          unit={lines[0].unit}
        />
      </section>
      <section className={page.card}>
        <h2 id="results">{list.title}</h2>
        <p>{list.hint}</p>
        <table className={table.table} aria-labelledby="results">
          <thead>
            <tr>
              <th scope="col">{t('weight.date')}</th>
              {source && (
                <th scope="col" className={table.text}>
                  {source.label}
                </th>
              )}
              {lines.map(({ name, unit }) => (
                <th key={name} scope="col">
                  {labelWithUnit(name, unit)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.list.content.map((record) => (
              <tr key={record.id}>
                <td>
                  <Link to={`${section.path}/${record.id}`} state={listState(params, { from: key })}>
                    {formatDate(record.date)}
                  </Link>
                </td>
                {source && <td className={table.text}>{source.read(record)}</td>}
                {lines.map(({ name, unit, decimals, read }) => (
                  <td key={name}>{formatValue(read(record), unit, decimals)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={history.list.page} listId="results" />
      </section>
    </>
  )
}
