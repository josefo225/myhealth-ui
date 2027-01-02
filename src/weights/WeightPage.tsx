import { Link, useLoaderData, useLocation } from 'react-router'
import { sectionOf, wayBack } from '../body/sections.ts'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { NoMachines } from '../machines/NoMachines.tsx'
import { DeleteWeight } from './DeleteWeight.tsx'
import { WeightForm } from './WeightForm.tsx'
import type { newWeightLoader, weightLoader } from './weightRoutes.ts'

const TEXTS = {
  weights: { new: 'weight.new', edit: 'weight.edit' },
  machines: { new: 'machine.new', edit: 'machine.edit' },
} as const

/** A new weight, or one to edit or delete, with the machine's result of that day. */
export function WeightPage() {
  const { weight, today, machines, mine } = useLoaderData<typeof newWeightLoader | typeof weightLoader>()
  const location = useLocation()
  const section = sectionOf(location.pathname)
  const texts = section.name === 'machines' ? TEXTS.machines : TEXTS.weights
  const title = t(weight ? texts.edit : texts.new)
  const listSearch = listSearchFrom(location)
  const back = wayBack(location.pathname, listSearch)

  return (
    <>
      <title>{pageTitle(title)}</title>
      <BackLink to={back.to} label={t(back.label)} />
      <h1>{title}</h1>
      <section className={page.card}>
        {section.name === 'machines' && mine.length === 0 && !weight?.composition ? (
          <NoMachines />
        ) : (
          <>
            {section.name === 'weights' && weight?.composition && (
              <p>
                <Link to={`/body/machines/${weight.id}`} className="button">
                  {t('machine.open')}
                </Link>
              </p>
            )}
            <WeightForm key={weight?.id} weight={weight} today={today} machines={machines} mine={mine} />
          </>
        )}
      </section>
      {weight && <DeleteWeight key={weight.id} weight={weight} listSearch={listSearch} />}
    </>
  )
}
