import { Loading } from './Loading.tsx'
import styles from './MessagePage.module.css'

/** While the app opens: the login is checked and the first page loads. */
export function LoadingPage() {
  return (
    <main className={styles.page}>
      <output>
        <Loading />
      </output>
    </main>
  )
}
