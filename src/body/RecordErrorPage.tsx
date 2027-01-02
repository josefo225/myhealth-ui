import { useLocation } from 'react-router'
import { listSearchFrom } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import { ItemErrorPage } from '../layout/ItemErrorPage.tsx'
import { sectionOf, wayBack } from './sections.ts'

/** A record of Body that doesn't exist. */
export function RecordErrorPage() {
  const location = useLocation()
  const back = wayBack(location.pathname, listSearchFrom(location))
  return (
    <ItemErrorPage
      title={t(sectionOf(location.pathname).notFound)}
      back={{ to: back.to, label: t(back.label) }}
    />
  )
}
