import type { Currency } from '../api/types'
import { currencySymbol, formatMoney } from '../format'
import { strings } from '../strings'
import { PencilIcon } from '../ui/icons'
import { APPROXIMATELY } from './foreign'
import { cn } from '../ui/cn'
import { AMOUNT } from '../ui/textStyles'

const RATE_PENDING = '…'

const CONVERTED = cn(AMOUNT, 'inline-flex min-h-touch items-center gap-2 border-0 bg-transparent p-0 text-[1.5rem] text-text [&_svg]:size-4 [&_svg]:text-muted')

export function ConvertedAmount({ amount, rateMissing, currency, language, onEdit }: {
  amount: string | null
  rateMissing: boolean
  currency: Currency
  language: string
  onEdit: () => void
}) {
  if (rateMissing) {
    return (
      <button type="button" className="glass pressable grid size-touch place-items-center rounded-full border-0 p-0 text-accent" aria-label={strings.rateTitle(currencySymbol(currency))} onClick={onEdit}>
        <PencilIcon />
      </button>
    )
  }
  if (amount === null) return <span className={CONVERTED} aria-busy="true">{`${APPROXIMATELY} ${RATE_PENDING}`}</span>
  const money = formatMoney(amount, currency, language)
  return (
    <button type="button" className={cn(CONVERTED, 'pressable')} aria-label={strings.convertedLabel(money)} onClick={onEdit}>
      {`${APPROXIMATELY} ${money}`}
      <PencilIcon />
    </button>
  )
}
