import { useState } from 'react'
import type { Currency } from '../api/types'
import { CURRENCIES } from '../currencies'
import { currencySymbol } from '../format'
import { CurrencyChoices } from '../groups/CurrencyChoices'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { Sheet } from '../ui/Sheet'
import { CAPTION, SHEET_TITLE } from '../ui/textStyles'
import { isQuickCurrency, QUICK_CURRENCIES } from './setupChoices'
import { STEP, STEP_HINT, STEP_TITLE, TILE, TILE_SELECTED, TILE_SYMBOL } from './setupStyles'

const OTHER_SYMBOL = '…'
const MORE_CURRENCIES = CURRENCIES.length - QUICK_CURRENCIES.length

export function CurrencyStep({ currency, onPick, onNext }: { currency: Currency; onPick: (currency: Currency) => void; onNext: () => void }) {
  const [searching, setSearching] = useState(false)
  const other = isQuickCurrency(currency) ? null : currency

  return (
    <div className={STEP}>
      <h1 className={STEP_TITLE}>{strings.setupCurrencyTitle}</h1>
      <p className={STEP_HINT}>{strings.setupCurrencyHint}</p>
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={strings.currencyFieldLabel}>
        {QUICK_CURRENCIES.map((code) => (
          <CurrencyTile key={code} symbol={currencySymbol(code)} name={strings.setupQuickCurrencies[code]} caption={code} selected={code === currency} onClick={() => onPick(code)} />
        ))}
        <CurrencyTile
          symbol={other ? currencySymbol(other) : OTHER_SYMBOL}
          name={other ? strings.currencyName(other) : strings.setupOtherCurrency}
          caption={other ?? strings.setupMoreCurrencies(MORE_CURRENCIES)}
          selected={other !== null}
          onClick={() => setSearching(true)}
        />
      </div>
      <Button className="mt-auto" onClick={onNext}>{strings.setupNext}</Button>
      {searching && (
        <Sheet label={strings.currencyFieldLabel} onClose={() => setSearching(false)}>
          <h2 className={SHEET_TITLE}>{strings.currencyFieldLabel}</h2>
          <CurrencyChoices value={currency} onChange={(picked) => { onPick(picked); setSearching(false) }} />
        </Sheet>
      )}
    </div>
  )
}

function CurrencyTile({ symbol, name, caption, selected, onClick }: { symbol: string; name: string; caption: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={selected} className={cn('glass', TILE, selected && TILE_SELECTED)} onClick={onClick}>
      <span className={TILE_SYMBOL} aria-hidden="true">{symbol}</span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-md font-action">{name}</span>
        <span className={cn(CAPTION, 'font-num', selected && 'text-on-glass-accent opacity-80')}>{caption}</span>
      </span>
    </button>
  )
}
