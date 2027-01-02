/**
 * The color theme: dark (the default) or light, set as `data-theme` on <html> (see index.css).
 * public/firstPaint.js applies the saved one before the first paint. The choice is kept in this device's
 * localStorage: only "dark" or "light", nothing sensitive.
 */
export type Theme = 'dark' | 'light'

const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Switches the theme, saves the choice and tells the subscribers (useTheme). */
export function setTheme(theme: Theme): void {
  const html = document.documentElement
  html.dataset.theme = theme
  // The browser's own bar follows the header's color.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(html).getPropertyValue('--color-header').trim())
  try {
    // The same key as in public/firstPaint.js.
    localStorage.setItem('myhealth.theme', theme)
  } catch {
    // Storage blocked (private mode, settings): the theme still applies until the next reload.
  }
  listeners.forEach((listener) => listener())
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
