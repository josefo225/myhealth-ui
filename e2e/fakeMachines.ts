const PARTS = ['LeftArm', 'RightArm', 'Trunk', 'LeftLeg', 'RightLeg']
const parts = ['lean', 'fat'].flatMap((kind) => PARTS.map((part) => `${kind}${part}Kilos`))

const split = (names: string) => [...names.split(' '), ...parts]

/** The fields of each machine, as the API gives them. */
const FIELDS = {
  INBODY: split(
    'waterLiters proteinKilos mineralKilos fatKilos muscleKilos waistHipRatio visceralFatLevel fatFreeKilos restingKcal',
  ),
  SMARTBODY: split('fatKilos fatFreeKilos waterLiters muscleKilos restingKcal visceralFatLevel'),
  OTHER: split(
    'fatPercent fatKilos fatFreeKilos waterLiters proteinKilos mineralKilos muscleKilos visceralFatLevel restingKcal waistHipRatio',
  ),
}

export const machines = Object.entries(FIELDS).map(([machine, fields]) => ({
  machine,
  fields: fields.map((name) => ({ name, required: name === 'fatKilos' && machine !== 'OTHER' })),
}))

type Values = Record<string, number | null>
export type Composition = Omit<Record<string, unknown>, 'fatKilos'> & { machine: string }

const oneDecimal = (value: number) => Math.round(value * 10) / 10

/** What the API adds to the values that were sent. */
export function calculate(sent: Composition, kilos: number): Composition & { fatKilos: number } {
  const every = [...new Set(Object.values(FIELDS).flat())]
  const values: Values = Object.fromEntries(every.map((name) => [name, (sent[name] as number) ?? null]))
  const fatKilos = values.fatPercent === null ? Number(values.fatKilos) : (values.fatPercent * kilos) / 100
  const percent = (value: number | null) => (value === null ? null : oneDecimal((value / kilos) * 100))
  const sum = [values.waterLiters, values.proteinKilos, values.mineralKilos, fatKilos]
  return {
    ...values,
    machine: sent.machine,
    fatKilos: Math.round(fatKilos * 100) / 100,
    percents: {
      fat: percent(fatKilos),
      fatFree: percent(values.fatFreeKilos),
      water: percent(values.waterLiters),
      protein: percent(values.proteinKilos),
      mineral: percent(values.mineralKilos),
      muscle: percent(values.muscleKilos),
    },
    addsUp: !sum.includes(null) && Math.abs(sum.reduce<number>((a, b) => a + Number(b), 0) - kilos) < 0.15,
  }
}

/** A complete result of an InBody, with invented numbers that go up and down with `index`. */
export function inventResult(kilos: number, index: number, machine = 'INBODY') {
  const fatKilos = oneDecimal(kilos * (0.27 + index * 0.002 + Math.sin(index) * 0.004))
  const lean = kilos - fatKilos
  const mineralKilos = oneDecimal(lean * 0.07)
  const proteinKilos = oneDecimal(lean * 0.2)
  const values: Values = {
    fatKilos,
    mineralKilos,
    proteinKilos,
    waterLiters: oneDecimal(lean - mineralKilos - proteinKilos),
    muscleKilos: oneDecimal(lean * 0.55),
    fatFreeKilos: oneDecimal(lean),
    waistHipRatio: 0.85,
    visceralFatLevel: 7,
    restingKcal: Math.round(370 + lean * 21.6),
  }
  for (const [part, share] of [
    ['LeftArm', 0.05],
    ['RightArm', 0.052],
    ['Trunk', 0.44],
    ['LeftLeg', 0.16],
    ['RightLeg', 0.161],
  ] as const) {
    values[`lean${part}Kilos`] = Math.round(lean * share * 100) / 100
    values[`fat${part}Kilos`] = Math.round(fatKilos * share * 100) / 100
  }
  return calculate({ machine, ...values }, kilos)
}
