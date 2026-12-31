import { useEffect, useId } from 'react'
import { useBlocker } from 'react-router'
import { t } from '../i18n/t.ts'
import styles from './UnsavedChanges.module.css'

function open(dialog: HTMLDialogElement | null) {
  dialog?.showModal()
}

/** Asks before leaving a form with changes: for another page of the app, or closing or reloading the tab. */
export function UnsavedChanges({ changed }: { changed: boolean }) {
  const titleId = useId()
  // Only another page: the skip link changes the address too (#main), but nothing is lost.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => changed && currentLocation.pathname !== nextLocation.pathname,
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

  if (blocker.state !== 'blocked') {
    return null
  }
  return (
    // Closing it, also with Escape, stays on the page.
    <dialog ref={open} onClose={blocker.reset} aria-labelledby={titleId} className={styles.dialog}>
      <h2 id={titleId}>{t('unsaved.title')}</h2>
      <p>{t('unsaved.text')}</p>
      <div className={styles.actions}>
        <button
          type="button"
          className="primary"
          onClick={(event) => event.currentTarget.closest('dialog')?.close()}
        >
          {t('unsaved.stay')}
        </button>
        <button type="button" onClick={blocker.proceed}>
          {t('unsaved.leave')}
        </button>
      </div>
    </dialog>
  )
}
