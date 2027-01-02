import type { Page } from '@playwright/test'
import { headers, refuse } from './fakeProfile.ts'

type Nutrients = Record<'kcal' | 'proteinGrams' | 'carbsGrams' | 'fatGrams', number>
type Portion = { name: string; amount: number }
type Typed = { name: string; unit: string; amount: number; nutrients: Nutrients; portions: Portion[] }
export type FakeFood = ReturnType<typeof inventFood>

/** What the API adds: the same values per 100, with one decimal. */
function per100({ amount, nutrients }: Typed): Nutrients {
  const calculate = (value: number) => Math.round((value / amount) * 1000) / 10
  return {
    kcal: calculate(nutrients.kcal),
    proteinGrams: calculate(nutrients.proteinGrams),
    carbsGrams: calculate(nutrients.carbsGrams),
    fatGrams: calculate(nutrients.fatGrams),
  }
}

/** An invented food: 120 kcal per 30 g, without portions, and what else is given. */
export function inventFood(id: number, more: Partial<Typed> & { active?: boolean; usda?: object } = {}) {
  const typed: Typed = {
    name: `Food ${id}`,
    unit: 'G',
    amount: 30,
    nutrients: { kcal: 120, proteinGrams: 3, carbsGrams: 20.5, fatGrams: 2.5 },
    portions: [],
  }
  const food = { id, ...typed, usda: null, active: true, version: 0, ...more }
  return { ...food, per100: per100(food) }
}

/** Without accents and capital letters, as the API compares the names. */
const plain = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * Answers the calls about foods in the browser, as the API does: pages by name, the two filters, the names that are
 * taken and the versions. Call it after `fakeProfile`, which answers the rest. The unit of a food in `inUse` stays.
 */
export async function fakeFoods(page: Page, initial: FakeFood[], inUse: number[] = []) {
  const backend = { foods: initial }

  await page.route(/^http:\/\/localhost:8083\/api\/v1\/foods(\/|\?|$)/, async (route) => {
    const request = route.request()
    const { pathname, searchParams: params } = new URL(request.url())
    const id = Number(/\/foods\/(\d+)/.exec(pathname)?.[1])
    const found = backend.foods.find((food) => food.id === id)
    if (id && !found) {
      return refuse(route, 404, { code: 'food.notFound' })
    }
    if (request.method() === 'GET') {
      const list = backend.foods
        .filter(({ active }) => active === (params.get('active') !== 'false'))
        .filter(({ name }) => plain(name).includes(plain(params.get('name') ?? '')))
        .toSorted((a, b) => a.name.localeCompare(b.name))
      const [size, number] = [20, Number(params.get('page') ?? 0)]
      const json = {
        content: list.slice(number * size, (number + 1) * size),
        page: { size, number, totalElements: list.length, totalPages: Math.ceil(list.length / size) },
      }
      return route.fulfill({ json: found ?? json, headers })
    }

    const { version, ...body } = request.postDataJSON()
    if (found && found.version !== version) {
      return refuse(route, 409, { code: 'conflict.version' })
    }
    const taken = backend.foods.find((food) => food !== found && plain(food.name) === plain(body.name ?? ''))
    if (taken) {
      const { id: takenId, name, active } = taken
      return refuse(route, 422, { code: 'food.nameTaken', args: { id: takenId, name, active } })
    }
    if (found && inUse.includes(id) && body.unit !== found.unit) {
      return refuse(route, 422, { code: 'food.unitInUse', args: { unit: found.unit } })
    }
    const food = { ...(found ?? inventFood(1000 + backend.foods.length)), ...body }
    const saved = { ...food, per100: per100(food), version: found ? found.version + 1 : 0 }
    backend.foods = [...backend.foods.filter((one) => one !== found), saved]
    return route.fulfill({ json: saved, headers })
  })
  return backend
}
