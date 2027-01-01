import { useId } from 'react'
import styles from './ConfirmDialog.module.css'

type ConfirmDialogProps = {
  title: string
  text: string
  /** The safe answer: it has the focus, and Escape does the same. */
  cancelLabel: string
  onCancel: () => void
  confirmLabel: string
  onConfirm: () => void
  /** Whether confirming takes something away for good. */
  danger?: boolean
}

/** Closing it gives the focus back to where it was. */
function open(dialog: HTMLDialogElement | null) {
  dialog?.showModal()
  return () => dialog?.close()
}

/**
 * A question before something is lost. It is open exactly while it is on the page: if the browser closed it by
 * itself, a fast second press would find it closed but not yet removed, and the question would not open again.
 */
export function ConfirmDialog({
  title,
  text,
  cancelLabel,
  onCancel,
  confirmLabel,
  onConfirm,
  danger = false,
}: ConfirmDialogProps) {
  const id = useId()

  return (
    <dialog
      ref={open}
      // Escape, and the back button of a phone.
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      // Some browsers can close it without asking first.
      onClose={(event) => {
        if (!event.currentTarget.open) {
          onCancel()
        }
      }}
      aria-labelledby={id}
      aria-describedby={`${id}-text`}
      className={styles.dialog}
    >
      <h2 id={id}>{title}</h2>
      <p id={`${id}-text`}>{text}</p>
      <div className={styles.actions}>
        <button type="button" className="primary" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={danger ? 'danger' : undefined} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
