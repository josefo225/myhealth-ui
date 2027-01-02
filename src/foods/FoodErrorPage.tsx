import { useLocation } from 'react-router'
import { listSearchFrom } from '../components/listSearch.ts'
import { t } from '../i18n/t.ts'
import { ItemErrorPage } from '../layout/ItemErrorPage.tsx'

/** A food that doesn't exist. */
export function FoodErrorPage() {
  const back = { to: `/foods${listSearchFrom(useLocation())}`, label: t('food.back') }
  return <ItemErrorPage title={t('food.notFound')} back={back} />
}
