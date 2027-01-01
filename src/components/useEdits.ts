import { useState } from 'react'
import type { ActionResult } from '../api/runAction.ts'

/**
 * The values of a form. Only what the user changed is kept: the other fields always show the saved values,
 * also when they are loaded again because someone changed them somewhere else.
 */
export function useEdits<Values extends Record<string, string>>(
  saved: Values,
  result: ActionResult<unknown> | undefined,
  saving: boolean,
  /** What the form starts with, still to save. */
  typed: Partial<Values> = {},
) {
  const [edits, setEdits] = useState<Partial<Values>>(typed)
  const [seenResult, setSeenResult] = useState(result)
  if (!saving && result !== seenResult) {
    setSeenResult(result)
    if (result?.status === 'saved') {
      setEdits({})
    }
  }

  const values: Values = { ...saved, ...edits }
  return {
    values,
    /** Whether a value differs from the saved one: only then there is something to save. */
    changed: toKey(values) !== toKey(saved),
    edit: (name: keyof Values, value: string) => setEdits((previous) => ({ ...previous, [name]: value })),
  }
}

/** "80,5" is the same as "80.5". */
function toKey(values: Record<string, string>): string {
  return JSON.stringify(Object.values(values).map((value) => value.trim().replace(',', '.')))
}
