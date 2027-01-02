import { useLoaderData, useLocation } from 'react-router'
import { wayBack } from '../body/sections.ts'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { TapeForm } from './TapeForm.tsx'
import { TapeOff } from './TapeOff.tsx'
import type { newTapeLoader, tapeLoader } from './tapeRoutes.ts'

/** A new record of the tape, or one to correct. */
export function TapeFormPage() {
  const { record, canAdd, today } = useLoaderData<typeof newTapeLoader | typeof tapeLoader>()
  const location = useLocation()
  const back = wayBack(location.pathname, listSearchFrom(location))
  const title = t(record ? 'tape.edit' : 'tape.new')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      <section className={page.card}>
        {record || canAdd ? <TapeForm key={record?.id} record={record} today={today} /> : <TapeOff />}
      </section>
    </>
  )
}
