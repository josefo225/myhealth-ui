import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { wayBack } from '../body/sections.ts'
import { formatWithUnit } from '../charts/valueText.ts'
import { AskFirst } from '../components/AskFirst.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { methodsOf } from './methods.ts'
import type { sessionLoader } from './skinfoldRoutes.ts'
import { FOLDS, type SkinfoldMethod, type SkinfoldResult } from './types.ts'

/** The skinfolds of a day, with what each method says. Every number is the API's. */
export function SessionPage() {
  const { session, methods, mine } = useLoaderData<typeof sessionLoader>()
  const location = useLocation()
  const [params] = useSearchParams()
  const listSearch = listSearchFrom(location)
  const back = wayBack(location.pathname, listSearch)
  const day = formatDate(session.date)
  const title = t('skinfold.session.title', { date: day })
  const hasNumbers = session.results.some(({ fatPercent }) => fatPercent !== null)

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      {params.get('done') === 'saved' && <SavedMessage text={t('skinfold.done.saved')} />}
      {methodsOf(session, methods, mine).map(({ method }) => (
        <MethodResult
          key={method}
          method={method}
          result={session.results.find((result) => result.method === method)}
        />
      ))}
      {hasNumbers && (
        <section className={page.card}>
          <h2>{t('skinfold.about')}</h2>
          <p>{t('skinfold.fatFree.text')}</p>
          <p>
            {session.weightKilos !== null && session.weightDate !== null
              ? t('skinfold.weight', {
                  kilos: session.weightKilos,
                  date: formatDate(session.weightDate),
                })
              : t('skinfold.noWeight')}
          </p>
        </section>
      )}
      <section className={page.card}>
        <h2 id="folds">{t('skinfold.folds')}</h2>
        <table className={table.table} aria-labelledby="folds">
          <thead>
            <tr>
              <th scope="col">{t('skinfold.fold')}</th>
              <th scope="col">mm</th>
            </tr>
          </thead>
          <tbody>
            {FOLDS.filter((fold) => session.folds[fold] !== null).map((fold) => (
              <tr key={fold}>
                <th scope="row">{t(`skinfold.fold.${fold}`)}</th>
                <td>{session.folds[fold]?.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={page.afterMessage}>
          <Link to={`/body/skinfolds/${session.id}/edit`} state={{ listSearch }} className="button">
            {t('skinfold.edit')}
          </Link>
        </p>
      </section>
      <AskFirst
        method="delete"
        label={t('skinfold.delete')}
        busyLabel={t('weight.deleting')}
        title={t('skinfold.delete.title', { date: day })}
        text={t('skinfold.delete.text')}
        cancelLabel={t('skinfold.delete.cancel')}
      >
        <input type="hidden" name="loaded" value={JSON.stringify(session)} />
        <input type="hidden" name="listSearch" value={listSearch} />
      </AskFirst>
    </>
  )
}

type MethodResultProps = {
  method: SkinfoldMethod
  /** Undefined when the session doesn't have all its folds. */
  result: SkinfoldResult | undefined
}

/** What one method says: its numbers, and how much to trust them, or why there are none. */
function MethodResult({ method, result }: MethodResultProps) {
  const rows = result && [
    { name: t('machine.value.fatKilos'), percent: result.fatPercent, kilos: result.fatKilos },
    { name: t('machine.value.fatFreeKilos'), percent: result.leanPercent, kilos: result.leanKilos },
  ]
  return (
    <section className={page.card}>
      <h2 id={method}>{t(`skinfold.method.${method}`)}</h2>
      {!result && <p>{t('skinfold.noResult')}</p>}
      {result?.outsideFormula && <p>{t('skinfold.outsideFormula')}</p>}
      {result && !result.outsideFormula && result.outsideStudyAge && <p>{t('skinfold.outsideStudyAge')}</p>}
      {rows && !result.outsideFormula && (
        <table className={table.table} aria-labelledby={method}>
          <thead>
            <tr>
              <th scope="col">{t('machine.value')}</th>
              <th scope="col">{t('machine.amount')}</th>
              <th scope="col">{t('machine.percent')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, percent, kilos }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{formatWithUnit(kilos, 'kg', 1)}</td>
                <td>{percent?.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
