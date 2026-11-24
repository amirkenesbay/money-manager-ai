import { useState } from 'react'
import type { Currency } from '../api/types'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import type { Bank, PresetBank } from './accountLook'
import { MAX_NAME_LENGTH } from './accountNaming'
import { BANK_ADD } from './accountStyles'
import { BankChoice } from './AccountSheetParts'
import { presetsOf, withPicked } from './bankPresets'
import type { CatalogBank } from './banks/bankCatalog'
import { findStackOf } from './banks/bankRegions'
import { BankSearch } from './banks/BankSearch'

export function BankPicker({ banks, currency, value, onPick, onType }: {
  banks: Bank[]
  currency: Currency
  value: string
  onPick: (preset: PresetBank) => void
  onType: (bank: string) => void
}) {
  const presets = withPicked(presetsOf(banks, currency), value)
  const [custom, setCustom] = useState(() => !presets.some((preset) => preset.bank === value))
  const pick = (preset: PresetBank) => {
    setCustom(false)
    onPick(preset)
  }
  const pickCatalogBank = (bank: CatalogBank) => pick({ bank: bank.name, color: bank.color })
  return (
    <>
      <div className="-mx-gutter -my-1.5 flex shrink-0 gap-2 overflow-x-auto px-gutter py-1.5 [scrollbar-width:none]">
        {presets.map((preset) => (
          <BankChoice key={preset.bank} preset={preset} count={banks.find((bank) => bank.name === preset.bank)?.accounts.length ?? 0} selected={!custom && value === preset.bank} onPick={() => pick(preset)} />
        ))}
        <button type="button" className={cn(BANK_ADD, custom && 'border-accent text-accent')} onClick={() => { setCustom(true); onType('') }}>
          <span aria-hidden="true" className="flex">
            {findStackOf(currency).map((logo, index) => <img key={logo} src={logo} alt="" className={cn('size-[22px] rounded-[7px] shadow-[0_0_0_2px_var(--bg)]', index > 0 && '-ml-2')} />)}
          </span>
          {strings.accountNewBank}
        </button>
      </div>
      {custom && <BankSearch query={value} currency={currency} maxLength={MAX_NAME_LENGTH} onQuery={onType} onPick={pickCatalogBank} />}
    </>
  )
}
