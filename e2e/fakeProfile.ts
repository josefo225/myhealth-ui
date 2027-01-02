import type { Page, Route } from '@playwright/test'
import { machines } from './fakeMachines.ts'

export const headers = { 'Access-Control-Allow-Origin': 'http://localhost:5175' }

export const invented = {
  heightCm: 170.5,
  birthDate: '1990-01-15',
  sex: 'FEMALE',
  activityLevel: 'LIGHT_MOVEMENT',
  machines: ['INBODY'],
  skinfoldMethods: [],
  tapeMeasures: false,
  version: 0,
}

type Profile = Omit<typeof invented, 'skinfoldMethods'> & { skinfoldMethods: string[] }

const EVERY_FOLD = [
  'chestMm',
  'axillaMm',
  'tricepsMm',
  'subscapularMm',
  'abdomenMm',
  'suprailiacMm',
  'thighMm',
]

/** What `GET /skinfold-methods` answers. */
export const skinfoldMethods = [
  {
    method: 'JACKSON_POLLOCK_3',
    maleFolds: ['chestMm', 'abdomenMm', 'thighMm'],
    femaleFolds: ['tricepsMm', 'suprailiacMm', 'thighMm'],
  },
  { method: 'JACKSON_POLLOCK_7', maleFolds: EVERY_FOLD, femaleFolds: EVERY_FOLD },
]

/**
 * Answers every call to the backend in the browser, so nothing is read or written in the real one. Keeps the
 * profile in memory (null: not created yet) and refuses an old version and a height over 250, as the API does.
 */
export async function fakeProfile(page: Page, initial: Profile | null) {
  const backend = { profile: initial, saves: 0 }

  await page.route('http://localhost:8083/**', async (route) => {
    const request = route.request()
    if (request.url().endsWith('/machines')) {
      return route.fulfill({ json: machines, headers })
    }
    if (request.url().endsWith('/skinfold-methods')) {
      return route.fulfill({ json: skinfoldMethods, headers })
    }
    if (/skinfolds|tape-measures/.test(request.url())) {
      // None: see `fakeRecords`.
      const none = { size: 1, number: 0, totalElements: 0, totalPages: 0 }
      return route.fulfill({ json: { content: [], page: none }, headers })
    }
    if (request.method() === 'GET') {
      return backend.profile
        ? route.fulfill({ json: backend.profile, headers })
        : refuse(route, 404, { code: 'profile.notFound' })
    }
    const body: Profile = request.postDataJSON()
    if (body.heightCm > 250) {
      const args = { value: '250', inclusive: true }
      const heightCm = { code: 'DecimalMax', message: 'must be less than or equal to 250', args }
      return refuse(route, 400, { code: 'request.validation', errors: { heightCm } })
    }
    if (backend.profile && body.version !== backend.profile.version) {
      return refuse(route, 409, { code: 'conflict.version' })
    }
    backend.saves += 1
    backend.profile = { ...body, version: (backend.profile?.version ?? -1) + 1 }
    return route.fulfill({ json: backend.profile, headers })
  })
  return backend
}

export function refuse(route: Route, status: number, problem: object) {
  return route.fulfill({ status, json: { ...problem, requestId: 'invented-request-id' }, headers })
}
