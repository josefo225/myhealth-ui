import styles from '../components/Choices.module.css'
import { chooseLanguage, language } from '../i18n/language.ts'
import { t } from '../i18n/t.ts'

/** The languages of the app. Choosing one opens the page again. */
export function LanguageChoice() {
  return (
    <div className={styles.choices}>
      {(['en', 'es'] as const).map((one) => (
        <button
          key={one}
          type="button"
          lang={one}
          aria-current={one === language ? 'true' : undefined}
          onClick={() => chooseLanguage(one)}
        >
          {t(`language.${one}`)}
        </button>
      ))}
    </div>
  )
}
