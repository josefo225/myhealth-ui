import type { MessageKey } from '../i18n/t.ts'

/** What the user has just done, in `?done=`. */
export const DONE: Partial<Record<string, MessageKey>> = {
  removed: 'machine.done.removed',
  deleted: 'weight.done.deleted',
}
