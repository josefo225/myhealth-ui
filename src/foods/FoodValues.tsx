import table from '../components/Table.module.css'
import { t } from '../i18n/t.ts'
import { NUTRIENTS, type Food } from './types.ts'

type FoodValuesProps = {
  food: Food
  /** The id of its heading. */
  labelledBy: string
}

/** What the label says, and the same per 100, which the API calculates. */
export function FoodValues({ food, labelledBy }: FoodValuesProps) {
  const { unit, amount, nutrients, per100 } = food
  // A label "per 100" says it already.
  const withLabel = amount !== 100
  return (
    <table className={table.table} aria-labelledby={labelledBy}>
      <thead>
        <tr>
          <th scope="col">{t('food.value')}</th>
          {withLabel && <th scope="col">{t(`food.per.${unit}`, { amount })}</th>}
          <th scope="col">{t(`food.per.${unit}`, { amount: 100 })}</th>
        </tr>
      </thead>
      <tbody>
        {NUTRIENTS.map((name) => (
          <tr key={name}>
            <th scope="row">{t(`food.nutrient.${name}`)}</th>
            {withLabel && <td>{nutrients[name]}</td>}
            <td>{per100[name].toFixed(1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
