import { useEffect, useLayoutEffect, useRef } from 'react'
import { useBlocker } from 'react-router'
import { t } from '../i18n/t.ts'
import { typedFrom } from './typedState.ts'
import { ConfirmDialog } from './ConfirmDialog.tsx'

/** Asks before leaving a form with changes: for another page of the app, or closing or reloading the tab. */
export function UnsavedChanges({ changed }: { changed: boolean }) {
  // React Router forgets this form a moment after it leaves the screen: a click in that moment would be stopped
  // by a question that nobody sees.
  const onScreen = useRef(false)
  useLayoutEffect(() => {
    onScreen.current = true
    return () => {
      onScreen.current = false
    }
  }, [])

  // Only another page: the skip link changes the address too (#main), but nothing is lost.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      onScreen.current &&
      changed &&
      currentLocation.pathname !== nextLocation.pathname &&
      // The next form starts with what was typed in this one.
      !typedFrom(nextLocation.state),
  )

  useEffect(() => {
    if (!changed) {
      return
    }
    // The browser asks with its own words.
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [changed])

  return blocker.state === 'blocked' ? (
    <ConfirmDialog
      title={t('unsaved.title')}
      text={t('unsaved.text')}
      cancelLabel={t('unsaved.stay')}
      onCancel={blocker.reset}
      confirmLabel={t('unsaved.leave')}
      onConfirm={blocker.proceed}
    />
  ) : null
}
