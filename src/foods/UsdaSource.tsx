import { t } from '../i18n/t.ts'

/** Where a food comes from. The USDA asks to be named; its names are only in English. */
export function UsdaSource({ name }: { name: string }) {
  return (
    <>
      <p>
        {t('food.usda.name')} <strong lang="en">{name}</strong>
      </p>
      <p>
        {t('food.usda.source')} {/* In another tab: coming back to this one would need a new login. */}
        <a href="https://fdc.nal.usda.gov" target="_blank" rel="noreferrer" lang="en">
          U.S. Department of Agriculture, FoodData Central
        </a>
      </p>
    </>
  )
}
