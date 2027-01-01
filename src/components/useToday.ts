import { useSyncExternalStore } from 'react'
import { today } from './days.ts'

/** Nothing tells when the day changes: it is read again on every render. */
const subscribe = () => () => {}

/** Today on the user's device, also in a page that stays open after midnight. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, today)
}
