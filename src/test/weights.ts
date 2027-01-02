import type { Composition, CompositionField, MachineInfo } from '../machines/types.ts'
import { COMPOSITION_FIELDS, PARTS } from '../machines/types.ts'
import type { Weight } from '../weights/types.ts'
import { answerRecords } from './records.ts'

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

/** The backend's answer to a GET of /weights, or of one of them. */
export function answerWeights(stored: Weight[], url: URL): Response {
  const all = url.searchParams.get('onlyWithComposition') !== 'true'
  return answerRecords(all ? stored : stored.filter(({ composition }) => composition), url, 'weight.notFound')
}
