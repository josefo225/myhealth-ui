import { useLoaderData, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import table from '../components/Table.module.css'
import { useToday } from '../components/useToday.ts'
import { formatDate } from '../i18n/formatDate.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { AddFirst } from './AddFirst.tsx'
import { GoalForm } from './GoalForm.tsx'
import styles from './GoalPage.module.css'
import type { goalLoader } from './goalRoutes.ts'
import { goalText } from './goalText.ts'

/** The current goal, the form for a new one, and the past ones. */
export function GoalPage() {
  const { missing, goal, list } = useLoaderData<typeof goalLoader>()
  const [params] = useSearchParams()
  const today = useToday()
  const past = list.content.filter(({ id }) => id !== goal?.id)

  return (
    <>
      <title>{pageTitle(t('goal.title'))}</title>
      <h1>{t('goal.title')}</h1>
      {!goal && params.get('done') === 'weight' && <SavedMessage text={t('goal.afterWeight')} />}
      <p>{t('goal.disclaimer')}</p>
      {goal && (
        <section className={page.card}>
          <h2>{t('goal.current')}</h2>
          <dl className={page.details}>
            <dt>{t('goal.type')}</dt>
            <dd>{goalText(goal)}</dd>
            <dt>{t('goal.target')}</dt>
            <dd>{t('goal.target.value', { kcal: goal.targetKcal })}</dd>
            <dt>{t('goal.since')}</dt>
            <dd>{formatDate(goal.startDate)}</dd>
          </dl>
          {goal.belowLimit && (
            <p className={styles.warning}>
              <Icon name="alert" size={24} />
              {t('goal.belowLimit', { min: goal.minTargetKcal })}
            </p>
          )}
        </section>
      )}
      <section className={page.card}>
        <h2>{t(goal ? 'goal.change' : 'goal.new')}</h2>
        {missing ? (
          <>
            <p>{t(`api.${missing}`)}</p>
            <AddFirst code={missing} />
          </>
        ) : (
          <>
            {goal && <p>{t(goal.startDate === today ? 'goal.replacesToday' : 'goal.change.text')}</p>}
            <GoalForm goal={goal} />
          </>
        )}
      </section>
      {list.page.totalElements > 1 && (
        <section className={page.card}>
          <h2 id="past-goals">{t('goal.past')}</h2>
          <table className={table.table} aria-labelledby="past-goals">
            <thead>
              <tr>
                <th scope="col">{t('goal.since')}</th>
                <th scope="col" className={table.text}>
                  {t('goal.type')}
                </th>
                <th scope="col">{t('goal.kcal')}</th>
              </tr>
            </thead>
            <tbody>
              {past.map((one) => (
                <tr key={one.id}>
                  <td>{formatDate(one.startDate)}</td>
                  <td className={table.text}>{goalText(one)}</td>
                  <td>{one.targetKcal}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={list.page} listId="past-goals" />
        </section>
      )}
    </>
  )
}
