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

function open(dialog: HTMLDialogElement | null) {
  dialog?.showModal()
}

/** A question before something is lost. It is open while it is on the page. */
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
      onClose={onCancel}
      aria-labelledby={id}
      aria-describedby={`${id}-text`}
      className={styles.dialog}
    >
      <h2 id={id}>{title}</h2>
      <p id={`${id}-text`}>{text}</p>
      <div className={styles.actions}>
        <button
          type="button"
          className="primary"
          // Closing it gives the focus back to where it was.
          onClick={(event) => event.currentTarget.closest('dialog')?.close()}
        >
          {cancelLabel}
        </button>
        <button type="button" className={danger ? 'danger' : undefined} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
