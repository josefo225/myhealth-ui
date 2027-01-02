import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { wayBack } from '../body/sections.ts'
import { formatValue } from '../charts/valueText.ts'
import { AskFirst } from '../components/AskFirst.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { tapeLoader } from './tapeRoutes.ts'
import { TAPE_FIELDS } from './types.ts'

/** What the tape measured on a day, with the waist-hip ratio, which the API calculates. */
export function TapePage() {
  const { record } = useLoaderData<typeof tapeLoader>()
  const location = useLocation()
  const [params] = useSearchParams()
  const listSearch = listSearchFrom(location)
  const back = wayBack(location.pathname, listSearch)
  const day = formatDate(record.date)
  const title = t('tape.record.title', { date: day })

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      {params.get('done') === 'saved' && <SavedMessage text={t('tape.done.saved')} />}
      <section className={page.card}>
        <h2 id="measures">{t('tape.measures')}</h2>
        <table className={table.table} aria-labelledby="measures">
          <thead>
            <tr>
              <th scope="col">{t('tape.measure')}</th>
              <th scope="col">cm</th>
            </tr>
          </thead>
          <tbody>
            {TAPE_FIELDS.filter((field) => record.measures[field] !== null).map((field) => (
              <tr key={field}>
                <th scope="row">{t(`tape.field.${field}`)}</th>
                <td>{formatValue(record.measures[field], 'cm')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {record.waistHipRatio !== null && (
          <p className={page.afterMessage}>{t('tape.ratio', { ratio: record.waistHipRatio })}</p>
        )}
        <p className={page.afterMessage}>
          <Link to={`/body/tape-measures/${record.id}/edit`} state={{ listSearch }} className="button">
            {t('tape.edit')}
          </Link>
        </p>
      </section>
      <AskFirst
        method="delete"
        label={t('tape.delete')}
        busyLabel={t('weight.deleting')}
        title={t('tape.delete.title', { date: day })}
        text={t('tape.delete.text')}
        cancelLabel={t('tape.delete.cancel')}
      >
        <input type="hidden" name="loaded" value={JSON.stringify(record)} />
        <input type="hidden" name="listSearch" value={listSearch} />
      </AskFirst>
    </>
  )
}
