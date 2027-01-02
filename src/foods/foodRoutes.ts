import { replace, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { loadPage } from '../api/loadPage.ts'
import { runAction } from '../api/runAction.ts'
import { withParams } from '../components/listSearch.ts'
import { toNumber } from '../components/toNumber.ts'
import { NUTRIENTS, type Food } from './types.ts'

/** The user's foods by name: the ones with some text in it, and the hidden ones, when the address says so. */
export function foodsLoader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams
  return loadPage<Food>(request, '/foods', {
    name: params.get('name'),
    active: params.get('active') === 'false' ? false : null,
  })
}

export function foodLoader({ params, request }: LoaderFunctionArgs) {
  return api.get<Food>(`/foods/${params.id}`, { signal: request.signal })
}

/**
 * Creates a food, changes the one the form loaded (its hidden field `loaded`), or only hides it or shows it again
 * (PATCH). Then it opens the food.
 */
export async function foodAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const params = new URLSearchParams(String(form.get('listSearch') ?? ''))
  const loaded: Food | null = JSON.parse(String(form.get('loaded')))
  const open = (id: number, changes: Record<string, string | null>) =>
    replace(`/foods/${id}${withParams(params, changes)}`)

  if (loaded && request.method === 'PATCH') {
    const { id, active, version } = loaded
    const result = await runAction(() => api.patch<Food>(`/foods/${id}/active`, { active: !active, version }))
    return result.status === 'saved' ? open(id, { done: active ? 'hidden' : 'shown' }) : result
  }

  const food = {
    name: form.get('name'),
    // The label of the USDA's foods can't change, so their form doesn't have it: it goes back as it came.
    ...(loaded?.usda
      ? { unit: loaded.unit, amount: loaded.amount, nutrients: loaded.nutrients }
      : {
          unit: form.get('unit'),
          amount: toNumber(form.get('amount')),
          nutrients: Object.fromEntries(
            NUTRIENTS.map((name) => [name, toNumber(form.get(`nutrients.${name}`))]),
          ),
        }),
    portions: readPortions(form),
  }
  const result = await runAction(() =>
    loaded
      ? api.put<Food>(`/foods/${loaded.id}`, { ...food, version: loaded.version })
      : api.post<Food>('/foods', food),
  )
  return result.status === 'saved'
    ? // A new food isn't hidden, and can be on any page.
      open(result.data.id, { done: 'saved', ...(!loaded && { page: null, active: null }) })
    : result
}

function readPortions(form: FormData) {
  const count = [...form.keys()].filter((name) => /^portions\[\d+\]\.name$/.test(name)).length
  return Array.from({ length: count }, (_, index) => ({
    name: form.get(`portions[${index}].name`),
    amount: toNumber(form.get(`portions[${index}].amount`)),
  }))
}
