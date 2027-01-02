import { Link, useLoaderData, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { listState, withParams } from '../components/listSearch.ts'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { foodsLoader } from './foodRoutes.ts'
import styles from './FoodsPage.module.css'
import { FoodSearch } from './FoodSearch.tsx'

/** The user's foods, by name. */
export function FoodsPage() {
  const list = useLoaderData<typeof foodsLoader>()
  const [params] = useSearchParams()
  const name = params.get('name')
  const hidden = params.get('active') === 'false'
  const count = list.page.totalElements

  return (
    <>
      <title>{pageTitle(t('food.title'))}</title>
      <div className={page.titleRow}>
        <h1>{t('food.title')}</h1>
        <Link to="/foods/new" state={listState(params)} className="button primary">
          <Icon name="plus" />
          {t('food.new')}
        </Link>
      </div>
      {count === 0 && !name && !hidden ? (
        <section className={page.card}>
          <h2>{t('food.empty.title')}</h2>
          <p>{t('food.empty.text')}</p>
          <Link to="/foods?active=false">{t('food.empty.hidden')}</Link>
        </section>
      ) : (
        <>
          <FoodSearch />
          <section className={page.card}>
            <h2 id="foods">{t(hidden ? 'food.list.hidden' : 'food.list.title')}</h2>
            {/* Announced after a search. */}
            <output className={styles.count}>
              {name && count > 0 && t('food.search.count', { name, count })}
              {name && count === 0 && t(hidden ? 'food.search.noneHidden' : 'food.search.none', { name })}
              {!name && count === 0 && t('food.list.noneHidden')}
            </output>
            {name && (
              <p>
                <Link to={{ search: withParams(params, { name: null, page: null }) }}>
                  {t('food.search.clear')}
                </Link>
              </p>
            )}
            {count > 0 && (
              <ul className={styles.list} aria-labelledby="foods">
                {list.content.map((food) => (
                  <li key={food.id}>
                    <Link to={`/foods/${food.id}`} state={listState(params)} className={styles.food}>
                      <span className={styles.name}>{food.name}</span>{' '}
                      <span className={styles.kcal}>
                        {t(`food.kcal.${food.unit}`, { kcal: food.per100.kcal })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Pagination page={list.page} listId="foods" />
          </section>
        </>
      )}
    </>
  )
}
