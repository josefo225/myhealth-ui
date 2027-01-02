import { useLoaderData, useLocation } from 'react-router'
import { wayBack } from '../body/sections.ts'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { NoMethods } from './NoMethods.tsx'
import { SkinfoldForm } from './SkinfoldForm.tsx'
import type { newSessionLoader, sessionLoader } from './skinfoldRoutes.ts'

/** A new session of skinfolds, or one to correct. */
export function SkinfoldFormPage() {
  const { session, today, methods, mine, sex } = useLoaderData<
    typeof newSessionLoader | typeof sessionLoader
  >()
  const location = useLocation()
  const back = wayBack(location.pathname, listSearchFrom(location))
  const title = t(session ? 'skinfold.edit' : 'skinfold.new')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      <section className={page.card}>
        {!session && mine.length === 0 ? (
          <NoMethods />
        ) : (
          <SkinfoldForm
            key={session?.id}
            session={session}
            today={today}
            methods={methods}
            mine={mine}
            sex={sex}
          />
        )}
      </section>
    </>
  )
}
