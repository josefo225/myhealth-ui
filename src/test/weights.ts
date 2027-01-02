import type { Composition, CompositionField, MachineInfo } from '../machines/types.ts'
import { COMPOSITION_FIELDS, PARTS } from '../machines/types.ts'
import type { Weight } from '../weights/types.ts'
import { jsonResponse } from './api.ts'

const optional = (names: CompositionField[]) => names.map((name) => ({ name, required: false }))

/** What `GET /machines` answers, shorter. */
export const machines: MachineInfo[] = [
  {
    machine: 'INBODY',
    fields: [
      ...optional(['waterLiters', 'proteinKilos', 'mineralKilos']),
      { name: 'fatKilos', required: true },
      ...optional(['muscleKilos', 'waistHipRatio', 'visceralFatLevel', 'restingKcal']),
      ...optional(PARTS.map((part) => `lean${part}Kilos` as const)),
      ...optional(PARTS.map((part) => `fat${part}Kilos` as const)),
    ],
  },
  {
    machine: 'SMARTBODY',
    fields: [
      { name: 'fatKilos', required: true },
      ...optional(['fatFreeKilos', 'waterLiters', 'muscleKilos', 'leanRightArmKilos', 'leanLeftArmKilos']),
    ],
  },
  { machine: 'OTHER', fields: optional(['fatPercent', 'fatKilos', 'waterLiters', 'waistHipRatio']) },
]

/** An invented result with only the fat, and what else is given. */
export function inventComposition(more: Partial<Composition> = {}): Composition {
  const empty = COMPOSITION_FIELDS.map((field) => [field, null])
  return {
    ...Object.fromEntries(empty),
    machine: 'INBODY',
    fatKilos: 16.1,
    percents: { fat: 20.1, fatFree: null, water: null, protein: null, mineral: null, muscle: null },
    addsUp: false,
    ...more,
  }
}

export const problem = (status: number, code: string, more: object = {}) =>
  jsonResponse(status, { code, requestId: 'req-1', ...more })

/** The backend's answer to a GET of /weights, or of one of them. */
export function answerWeights(stored: Weight[], { pathname, searchParams: params }: URL): Response {
  const id = /\/weights\/(.+)$/.exec(pathname)?.[1]
  if (id) {
    const found = stored.find((one) => String(one.id) === id)
    return found ? jsonResponse(200, found) : problem(404, 'weight.notFound')
  }
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? '9999-12-31']
  const [size, number] = [Number(params.get('size') ?? 20), Number(params.get('page') ?? 0)]
  const all = stored
    .filter(({ date }) => date >= from && date <= to)
    .filter(({ composition }) => composition || params.get('onlyWithComposition') !== 'true')
    .toSorted((a, b) => b.date.localeCompare(a.date))
  return jsonResponse(200, {
    content: all.slice(number * size, (number + 1) * size),
    page: { size, number, totalElements: all.length, totalPages: Math.ceil(all.length / size) },
  })
}
