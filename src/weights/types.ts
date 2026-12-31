export type Weight = {
  id: number
  date: string
  kilos: number
  /** Null without a profile. */
  bmi: number | null
  /** What a machine measured; null without one. Not shown yet, but an edit must send it back as it came. */
  composition: Record<string, unknown> | null
  version: number
}
