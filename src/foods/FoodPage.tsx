import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { listSearchFrom } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { t, type MessageKey } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { foodLoader } from './foodRoutes.ts'
import { FoodValues } from './FoodValues.tsx'
import { HideFood } from './HideFood.tsx'
import { UsdaSource } from './UsdaSource.tsx'

/** What the user has just done, in `?done=`. */
const DONE: Partial<Record<string, MessageKey>> = {
  saved: 'food.done.saved',
  hidden: 'food.done.hidden',
  shown: 'food.done.shown',
}

/** Everything about a food. */
export function FoodPage() {
  const food = useLoaderData<typeof foodLoader>()
  const location = useLocation()
  const [params] = useSearchParams()
  const listSearch = listSearchFrom(location)
  const done = DONE[params.get('done') ?? '']

  return (
    <>
      <title>{pageTitle(food.name, t('food.title'))}</title>
      <BackLink to={`/foods${listSearch}`} label={t('food.back')} />
      <h1>{food.active ? food.name : t('food.hiddenName', { name: food.name })}</h1>
      {/* A new one for each change: it takes the focus again. */}
      {done && <SavedMessage key={food.version} text={t(done)} />}
      <section className={page.card}>
        <h2 id="values">{t('food.values')}</h2>
        <FoodValues food={food} labelledBy="values" />
        <div className={page.afterMessage}>
          {food.usda && <UsdaSource name={food.usda.name} />}
          <Link to={`/foods/${food.id}/edit`} state={{ listSearch }} className="button">
            {t('food.edit')}
          </Link>
        </div>
      </section>
      <section className={page.card}>
        <h2 id="portions">{t('food.portions')}</h2>
        {food.portions.length === 0 ? (
          <p>{t('food.portions.none')}</p>
        ) : (
          <table className={table.table} aria-labelledby="portions">
            <thead>
              <tr>
                <th scope="col">{t('food.portion.name')}</th>
                <th scope="col">{t(`food.portion.amount.${food.unit}`)}</th>
              </tr>
            </thead>
            <tbody>
              {/* The API doesn't accept two with the same name. */}
              {food.portions.map(({ name, amount }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <HideFood food={food} listSearch={listSearch} />
    </>
  )
}
