import { Icon } from './Icon.tsx'
import styles from './SavedMessage.module.css'

/** Outside the component: a new function on every render would take the focus every time. */
function focus(element: HTMLElement | null) {
  element?.focus()
}

/** The confirmation after saving. It takes the focus, because the Save button is disabled again. */
export function SavedMessage({ text }: { text: string }) {
  return (
    <output ref={focus} tabIndex={-1} className={styles.saved}>
      <Icon name="check" />
      {text}
    </output>
  )
}
