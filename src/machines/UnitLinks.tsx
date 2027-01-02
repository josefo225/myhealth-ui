import { useSearchParams } from 'react-router'
import { ParamLinks } from '../charts/ParamLinks.tsx'
import { t } from '../i18n/t.ts'
import { readUnit } from './measures.ts'

/** The values as a part of the weight, or as an amount, in `?unit=`. */
export function UnitLinks({ amount }: { amount: string }) {
  const [params] = useSearchParams()
  return (
    <ParamLinks
      param="unit"
      label={t('machine.unit')}
      options={[
        { value: 'percent', label: '%' },
        { value: 'amount', label: amount },
      ]}
      current={readUnit(params)}
      start="percent"
    />
  )
}
