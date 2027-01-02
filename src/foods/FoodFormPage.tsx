import { useLoaderData, useLocation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { FoodForm } from './FoodForm.tsx'
import type { foodLoader } from './foodRoutes.ts'

/** A new food, or one to correct. */
export function FoodFormPage() {
  const food = useLoaderData<typeof foodLoader | undefined>() ?? null
  const location = useLocation()
  const title = t(food ? 'food.edit' : 'food.new')

  return (
    <>
      <title>{pageTitle(title, t('food.title'))}</title>
      <BackLink to={`/foods${listSearchFrom(location)}`} label={t('food.back')} />
      <h1>{title}</h1>
      <section className={page.card}>
        <FoodForm key={food?.id} food={food} />
      </section>
    </>
  )
}
