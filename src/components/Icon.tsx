import type { ReactNode } from 'react'
import styles from './Icon.module.css'

/** The soft inner fill that gives the icons their duotone look (the same color, faint). */
const DUO = { fill: 'currentColor', fillOpacity: 0.22 } as const

/*
 * The app's own icons, drawn for it (no icon package): 24×24, bold rounded strokes in the
 * text color, with a faint duotone fill. Add one here when a page needs it.
 */
const ICONS = {
  // The app's logo, as in public/favicon.svg.
  logo: (
    <>
      <path
        d="M12 20.5C5 15.5 3 12 3 8.7A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 9 1.9c0 3.3-2 6.8-9 11.8Z"
        {...DUO}
      />
      <path d="M12 20.5C5 15.5 3 12 3 8.7A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 9 1.9c0 3.3-2 6.8-9 11.8Z" />
      <path d="M6.5 12H10l1.5-3 2 5 1.3-2h2.7" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...DUO} />
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20.5v-6h5v6" />
    </>
  ),
  foods: (
    <>
      <path
        d="M12 8c-1.5-1.3-3.3-1.6-4.9-.9C5 8 4 10.3 4 12.8c0 4 2.8 7.7 5.4 7.7 1 0 1.6-.5 2.6-.5s1.6.5 2.6.5c2.6 0 5.4-3.7 5.4-7.7 0-2.5-1-4.8-3.1-5.7C15.3 6.4 13.5 6.7 12 8z"
        {...DUO}
      />
      <path d="M12 8c-1.5-1.3-3.3-1.6-4.9-.9C5 8 4 10.3 4 12.8c0 4 2.8 7.7 5.4 7.7 1 0 1.6-.5 2.6-.5s1.6.5 2.6.5c2.6 0 5.4-3.7 5.4-7.7 0-2.5-1-4.8-3.1-5.7C15.3 6.4 13.5 6.7 12 8zM12 8c0-2.2 1-4 3-4.7" />
    </>
  ),
  body: (
    <>
      <path d="M5.5 20.5V17a6.5 6.5 0 0 1 13 0v3.5z" {...DUO} />
      <circle cx="12" cy="6.5" r="3" />
      <path d="M5.5 20.5V17a6.5 6.5 0 0 1 13 0v3.5z" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M7.5 12h.01M12 12h.01M16.5 12h.01" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  back: <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />,
  up: <path d="M12 19.5v-15M6 10.5l6-6 6 6" />,
  down: <path d="M12 4.5v15M6 13.5l6 6 6-6" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" {...DUO} />
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  trash: (
    <>
      <path d="M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12z" {...DUO} />
      <path d="M3.5 7.5h17M9 7.5V4.5h6v3M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12M10 11.5v5M14 11.5v5" />
    </>
  ),
  logout: (
    <>
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" {...DUO} />
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M9.5 16.5 5 12l4.5-4.5M5 12h10.5" />
    </>
  ),
  alert: (
    <>
      <path
        d="M10.3 4.2 2.6 17.6A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-2.9L13.7 4.2a2 2 0 0 0-3.4 0z"
        {...DUO}
      />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  save: <path d="m4.5 12.5 4.8 4.8L19.5 7" />,
  check: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.3 2.8 2.8L16 9.8" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" {...DUO} />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" {...DUO} />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

type IconProps = {
  name: IconName
  /** Pixels; the default fits next to body text. */
  size?: number
}

/** One of the app's icons; decorative, so the text next to it says what it means. */
export function Icon({ name, size = 18 }: IconProps) {
  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
