import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import firstPaint from '../../public/firstPaint.js?raw'

const html = document.documentElement

/** What a new page does: first public/firstPaint.js, as the browser runs it, and then the app. */
async function openPage(browserLanguage: string) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(browserLanguage)
  const script = document.createElement('script')
  script.textContent = firstPaint
  document.head.append(script)
  script.remove()

  vi.resetModules()
  const { t } = await import('./t.ts')
  return { lang: html.lang, text: t('form.save') }
}

const english = { lang: 'en', text: 'Save' }
const spanish = { lang: 'es', text: 'Guardar' }

function clean() {
  localStorage.clear()
  html.removeAttribute('lang')
  delete html.dataset.theme
}
beforeEach(clean)
afterEach(clean)

describe('the language of the app', () => {
  it.each(['es', 'es-MX', 'es-ES', 'ES-419'])('is Spanish in a browser in %s', async (browserLanguage) => {
    expect(await openPage(browserLanguage)).toEqual(spanish)
  })

  it.each(['en-US', 'de', 'est', ''])('is English in a browser in "%s"', async (browserLanguage) => {
    expect(await openPage(browserLanguage)).toEqual(english)
  })

  it('is the saved one, whatever the browser has', async () => {
    localStorage.setItem('myhealth.language', 'en')
    expect(await openPage('es-MX')).toEqual(english)
    localStorage.setItem('myhealth.language', 'es')
    expect(await openPage('en-US')).toEqual(spanish)
  })

  it("is the browser's when the saved value isn't a language of the app", async () => {
    localStorage.setItem('myhealth.language', 'fr')
    expect(await openPage('es')).toEqual(spanish)
  })

  it("is the browser's when the storage is blocked, and the theme is still set", async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    expect(await openPage('es')).toEqual(spanish)
    expect(html.dataset.theme).toBe('dark')
  })

  it("stays the same when the browser's translator changes <html lang>", async () => {
    await openPage('en-US')
    const { t } = await import('./t.ts')
    html.lang = 'es'
    expect(t('form.save')).toBe('Save')
  })
})
