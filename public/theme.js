// Sets the saved theme before the first paint: dark, unless this device chose light. index.html loads it as
// it is (an inline script would break the Content-Security-Policy). src/layout/theme.ts changes the theme.
;(() => {
  let theme = 'dark'
  try {
    theme = localStorage.getItem('myhealth.theme') === 'light' ? 'light' : 'dark'
  } catch {
    // Storage blocked: the default theme.
  }
  document.documentElement.dataset.theme = theme
  if (theme === 'light') {
    // The same color as --color-header in src/index.css, which isn't loaded yet.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff')
  }
})()
