import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { wayBack } from '../body/sections.ts'
import { formatValue, formatWithUnit } from '../charts/valueText.ts'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { resultLoader } from './machineRoutes.ts'
import { RemoveResult } from './RemoveResult.tsx'
import { PARTS, type Composition, type CompositionField } from './types.ts'
import { shortLabel, unitOf } from './values.ts'

/** The values that make the whole weight, with their percentage. */
const SUM = [
  { field: 'waterLiters', percent: 'water' },
  { field: 'proteinKilos', percent: 'protein' },
  { field: 'mineralKilos', percent: 'mineral' },
  { field: 'fatKilos', percent: 'fat' },
] as const

/** They are already inside the ones above. */
const INSIDE = [
  { field: 'muscleKilos', percent: 'muscle' },
  { field: 'fatFreeKilos', percent: 'fatFree' },
] as const

const OTHERS = ['visceralFatLevel', 'waistHipRatio', 'restingKcal'] as const

/** What a machine printed on a day. The numbers are the machine's, and the percentages the API's. */
export function ResultPage() {
  const { weight, composition } = useLoaderData<typeof resultLoader>()
  const location = useLocation()
  const [params] = useSearchParams()
  const listSearch = listSearchFrom(location)
  const back = wayBack(location.pathname, listSearch)
  const title = t('machine.result.title', { date: formatDate(weight.date) })

  const others = OTHERS.filter((field) => composition[field] !== null)
  const parts = PARTS.filter(
    (part) => composition[`lean${part}Kilos`] !== null || composition[`fat${part}Kilos`] !== null,
  )

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      {params.get('done') === 'saved' && <SavedMessage text={t('machine.done.saved')} />}
      <section className={page.card}>
        <dl className={page.details}>
          <dt>{t('machine.machine')}</dt>
          <dd>{t(`machine.${composition.machine}`)}</dd>
          <dt>{t('weight.title')}</dt>
          <dd>{t('machine.weight', { kilos: weight.kilos })}</dd>
          {weight.bmi !== null && (
            <>
              <dt>{t('weight.bmi')}</dt>
              <dd>{weight.bmi}</dd>
            </>
          )}
        </dl>
        <Link to={`/body/machines/${weight.id}/edit`} state={{ listSearch }} className="button">
          {t('machine.edit')}
        </Link>
      </section>
      <section className={page.card}>
        <h2 id="sum">{t(composition.addsUp ? 'machine.sum' : 'machine.values')}</h2>
        <p>{t(composition.addsUp ? 'machine.sum.text' : 'machine.values.text')}</p>
        <ValuesTable labelledBy="sum" composition={composition} rows={SUM}>
          {composition.addsUp && (
            <tfoot>
              <tr>
                <th scope="row">{t('machine.total')}</th>
                <td>{formatWithUnit(weight.kilos, 'kg')}</td>
              </tr>
            </tfoot>
          )}
        </ValuesTable>
      </section>
      {INSIDE.some(({ field }) => composition[field] !== null) && (
        <section className={page.card}>
          <h2 id="inside">{t('machine.inside')}</h2>
          <p>{t('machine.inside.text')}</p>
          <ValuesTable labelledBy="inside" composition={composition} rows={INSIDE} />
        </section>
      )}
      {others.length > 0 && (
        <section className={page.card}>
          <h2>{t('machine.others')}</h2>
          <dl className={page.details}>
            {others.map((field) => (
              <div key={field}>
                <dt>{shortLabel(field)}</dt>
                <dd>{composition[field]}</dd>
              </div>
            ))}
          </dl>
          {composition.restingKcal !== null && <p>{t('machine.resting.text')}</p>}
        </section>
      )}
      {parts.length > 0 && (
        <section className={page.card}>
          <h2 id="parts">{t('machine.parts')}</h2>
          <table className={table.table} aria-labelledby="parts">
            <thead>
              <tr>
                <th scope="col">{t('machine.part')}</th>
                <th scope="col">{t('machine.parts.lean')}</th>
                <th scope="col">{t('machine.parts.fat')}</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((part) => (
                <tr key={part}>
                  <th scope="row">{t(`machine.part.${part}`)}</th>
                  <td>{formatValue(composition[`lean${part}Kilos`], 'kg')}</td>
                  <td>{formatValue(composition[`fat${part}Kilos`], 'kg')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <RemoveResult weight={weight} listSearch={listSearch} />
    </>
  )
}

type ValuesTableProps = {
  labelledBy: string
  composition: Composition
  rows: readonly { field: CompositionField; percent: keyof Composition['percents'] }[]
  children?: React.ReactNode
}

/** The values the machine gave, each with its part of the weight. */
function ValuesTable({ labelledBy, composition, rows, children }: ValuesTableProps) {
  return (
    <table className={table.table} aria-labelledby={labelledBy}>
      <thead>
        <tr>
          <th scope="col">{t('machine.value')}</th>
          <th scope="col">{t('machine.amount')}</th>
          <th scope="col">{t('machine.percent')}</th>
        </tr>
      </thead>
      <tbody>
        {rows
          .filter(({ field }) => composition[field] !== null)
          .map(({ field, percent }) => (
            <tr key={field}>
              <th scope="row">{shortLabel(field).replace(/ \(.+\)$/, '')}</th>
              <td>{formatWithUnit(composition[field], unitOf(field))}</td>
              <td>{formatValue(composition.percents[percent], '%')}</td>
            </tr>
          ))}
      </tbody>
      {children}
    </table>
  )
}
