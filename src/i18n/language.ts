export type Language = 'en' | 'es'

/**
 * The language of the whole app, which public/firstPaint.js chose and set in <html lang>. Read only once: the
 * browser's own translator changes that attribute while the page is open.
 */
export const language: Language = document.documentElement.lang === 'es' ? 'es' : 'en'

/** Saves the choice in this device and opens the page again with it. */
export function chooseLanguage(chosen: Language): void {
  try {
    // The same key as in public/firstPaint.js.
    localStorage.setItem('myhealth.language', chosen)
  } catch {
    // Storage blocked (private mode, settings): the browser's language stays.
  }
  window.location.reload()
}
