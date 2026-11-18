import { useState } from 'react'
import type { Currency } from '../api/types'
import { CURRENCIES } from '../currencies'
import { currencySymbol } from '../format'
import { strings } from '../strings'
import { TEXT_FIELD } from '../ui/fieldStyles'
import { CAPTION } from '../ui/textStyles'

const LIST = 'flex max-h-68 flex-col overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
const ROW = 'grid min-h-12 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 border-0 border-b border-line bg-transparent px-1 text-left text-lg text-text aria-checked:font-action aria-checked:text-accent disabled:cursor-not-allowed disabled:opacity-50'

export function CurrencyChoices({ value, disabled = false, onChange }: { value: Currency; disabled?: boolean; onChange: (currency: Currency) => void }) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase()
  const found = CURRENCIES.filter((currency) => matches(currency, needle))
  return (
    <div className="flex flex-col gap-3">
      <input
        className={TEXT_FIELD}
        type="search"
        aria-label={strings.currencySearchLabel}
        placeholder={strings.currencySearchLabel}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {found.length === 0 && <p className={CAPTION}>{strings.iconSearchEmpty}</p>}
      <div className={LIST} role="radiogroup" aria-label={strings.currencyFieldLabel}>
        {found.map((currency) => (
          <button
            key={currency}
            type="button"
            role="radio"
            className={ROW}
            aria-checked={currency === value}
            aria-label={`${strings.currencyName(currency)} ${currency}`}
            disabled={disabled}
            onClick={() => onChange(currency)}
          >
            <span className="font-num text-[1.125rem]" aria-hidden="true">{currencySymbol(currency)}</span>
            <span className="truncate" aria-hidden="true">{strings.currencyName(currency)}</span>
            <span className={CAPTION} aria-hidden="true">{currency}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function matches(currency: Currency, needle: string): boolean {
  if (needle === '') return true
  return [currency, strings.currencyName(currency), currencySymbol(currency)].some((text) => text.toLocaleLowerCase().includes(needle))
}
