import { useState, type ReactNode } from 'react'
import { useFetcher } from 'react-router'
import type { ActionResult } from '../api/runAction.ts'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { ErrorMessage } from './ErrorMessage.tsx'
import { Icon } from './Icon.tsx'
import page from './Page.module.css'
import { useFocusError } from './useFocusError.ts'

type AskFirstProps = {
  /** What the page's action gets. */
  method: 'put' | 'delete'
  /** What the button does, also the heading and the yes of the question. */
  label: string
  busyLabel: string
  title: string
  text: string
  cancelLabel: string
  /** The hidden fields. */
  children: ReactNode
}

/** The card of something that can't be undone: a button that asks first. */
export function AskFirst({ method, label, busyLabel, title, text, cancelLabel, children }: AskFirstProps) {
  const fetcher = useFetcher<ActionResult<unknown>>()
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data
  const formRef = useFocusError(result, busy)
  const [asking, setAsking] = useState(false)

  function handleConfirm() {
    setAsking(false)
    formRef.current?.requestSubmit()
  }

  return (
    <section className={page.card}>
      <h2>{label}</h2>
      <fetcher.Form method={method} ref={formRef} className={page.form}>
        {children}
        {!busy && result?.status === 'error' && <ErrorMessage error={result.error} />}
        <button type="button" className="danger" disabled={busy} onClick={() => setAsking(true)}>
          <Icon name="trash" />
          {busy ? busyLabel : label}
        </button>
      </fetcher.Form>
      {asking && (
        <ConfirmDialog
          title={title}
          text={text}
          cancelLabel={cancelLabel}
          onCancel={() => setAsking(false)}
          confirmLabel={label}
          onConfirm={handleConfirm}
          danger
        />
      )}
    </section>
  )
}
