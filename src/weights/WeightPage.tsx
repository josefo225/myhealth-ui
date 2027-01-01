import { useLoaderData, useLocation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { DeleteWeight } from './DeleteWeight.tsx'
import { WeightForm } from './WeightForm.tsx'
import type { newWeightLoader, weightLoader } from './weightRoutes.ts'

/** A new weight, or one to edit or delete. */
export function WeightPage() {
  const { weight, today } = useLoaderData<typeof newWeightLoader | typeof weightLoader>()
  const listSearch = listSearchFrom(useLocation().state)
  const title = t(weight ? 'weight.edit' : 'weight.new')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to="/body" label={t('weight.back')} />
      <h1>{title}</h1>
      <section className={page.card}>
        {weight?.composition && <p>{t('weight.composition')}</p>}
        <WeightForm key={weight?.id} weight={weight} today={today} listSearch={listSearch} />
      </section>
      {weight && <DeleteWeight key={weight.id} weight={weight} listSearch={listSearch} />}
    </>
  )
}
