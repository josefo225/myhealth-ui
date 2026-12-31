import { useEffect, useRef } from 'react'
import type { ActionResult } from '../api/runAction.ts'

/**
 * For the form of an action: when saving fails, moves the focus to the first field with an error, or back
 * to the Save button, which lost it while it was disabled, or to the message if the button stays disabled.
 */
export function useFocusError(result: ActionResult<unknown> | undefined, saving: boolean) {
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (!saving && result?.status === 'error') {
      const form = formRef.current
      const invalid = form?.querySelector<HTMLElement>('[aria-invalid="true"]')
      const target =
        // A choice can't take the focus itself: its chosen option does, or the first one.
        invalid?.querySelector<HTMLElement>('input:checked') ??
        invalid?.querySelector('input') ??
        invalid ??
        form?.querySelector('button:enabled') ??
        // Nothing is left to save.
        form?.querySelector<HTMLElement>('[role="alert"]')
      target?.focus()
    }
  }, [result, saving])
  return formRef
}
