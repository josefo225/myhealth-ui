// Sets the theme and the language before the first paint. index.html loads it as it is (an inline script would
// break the Content-Security-Policy).
;(() => {
  let savedLanguage = null
  let savedTheme = null
  try {
    savedLanguage = localStorage.getItem('myhealth.language')
    savedTheme = localStorage.getItem('myhealth.theme')
  } catch {
    // Storage blocked: as if nothing was saved.
  }
  const html = document.documentElement

  // The one chosen with src/i18n/language.ts, or the browser's: any kind of Spanish, or else English.
  const browserLanguage = /^es(-|$)/i.test(navigator.language) ? 'es' : 'en'
  html.lang = savedLanguage === 'en' || savedLanguage === 'es' ? savedLanguage : browserLanguage

  // Dark, unless src/layout/theme.ts saved light.
  const theme = savedTheme === 'light' ? 'light' : 'dark'
  html.dataset.theme = theme
  if (theme === 'light') {
    // The same color as --color-header in src/index.css, which isn't loaded yet.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff')
  }
})()
