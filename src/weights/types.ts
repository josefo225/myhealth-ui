import type { Composition } from '../machines/types.ts'

export type Weight = {
  id: number
  date: string
  kilos: number
  /** Null without a profile. */
  bmi: number | null
  /** What a machine measured; null without one. */
  composition: Composition | null
  version: number
}
