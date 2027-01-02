/** How the values that exist as both are shown, in `?unit=`. */
export type UnitChoice = 'percent' | 'amount'

export const readUnit = (params: URLSearchParams): UnitChoice =>
  params.get('unit') === 'amount' ? 'amount' : 'percent'
