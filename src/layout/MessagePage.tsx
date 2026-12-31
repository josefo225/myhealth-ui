import type { ReactNode } from 'react'
import { Brand } from './Brand.tsx'
import styles from './MessagePage.module.css'
import { pageTitle } from './pageTitle.ts'

type MessagePageProps = {
  title: string
  /** What happened. */
  children: ReactNode
  /** The buttons: what the user can do now. */
  actions: ReactNode
}

/** A page without the navigation, for when the app can't show the one the user wanted. */
export function MessagePage({ title, children, actions }: MessagePageProps) {
  return (
    <main className={styles.page}>
      <title>{pageTitle(title)}</title>
      <Brand />
      <div className={styles.card}>
        <h1>{title}</h1>
        {children}
        <div className={styles.actions}>{actions}</div>
      </div>
    </main>
  )
}
