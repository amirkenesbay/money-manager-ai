import { useState } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol } from '../format'
import { strings } from '../strings'
import { ChevronRightIcon } from '../ui/icons'
import { ROW_BUTTON, ROW_TITLE } from '../ui/rowStyles'
import { Sheet } from '../ui/Sheet'
import { CAPTION, SHEET_TITLE } from '../ui/textStyles'
import { CurrencyChoices } from './CurrencyChoices'
import { cn } from '../ui/cn'

const VALUE = cn(CAPTION, 'font-num')

export function CurrencyPickerRow({ value, onChange }: { value: Currency; onChange: (currency: Currency) => void }) {
  const [open, setOpen] = useState(false)
  const pick = (currency: Currency) => {
    onChange(currency)
    setOpen(false)
  }
  return (
    <>
      <button type="button" className={ROW_BUTTON} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className={cn(ROW_TITLE, 'grow')}>{strings.currencyFieldLabel}</span>
        <span className={VALUE}>{currencySymbol(value)} {strings.currencyName(value)}</span>
        <ChevronRightIcon />
      </button>
      {open && (
        <Sheet label={strings.currencyFieldLabel} onClose={() => setOpen(false)}>
          <h2 className={SHEET_TITLE}>{strings.currencyFieldLabel}</h2>
          <CurrencyChoices value={value} onChange={pick} />
        </Sheet>
      )}
    </>
  )
}
