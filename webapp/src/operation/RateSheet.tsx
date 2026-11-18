import { useState } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { Switch } from '../ui/Switch'
import { SwapIcon } from '../ui/icons'
import { parseAmount } from './amount'
import { convertAmount, rateInputText, rateText } from './foreign'
import { LINK_BUTTON } from '../ui/styles'
import { AMOUNT, SHEET_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'

const RATE_PENDING = '…'

export function RateSheet({ from, to, amount, rate, custom, remembered, language, onDone, onReset, onClose }: {
  from: Currency
  to: Currency
  amount: string | null
  rate: number | null
  custom: boolean
  remembered: boolean
  language: string
  onDone: (rate: number | null, remember: boolean) => void
  onReset: () => void
  onClose: () => void
}) {
  const [totalText, setTotalText] = useState(rate !== null && amount !== null ? rateInputText(Number(convertAmount(amount, rate)), language) : '')
  const [remember, setRemember] = useState(remembered)
  const total = parseAmount(totalText)
  const typedRate = total !== null && amount !== null && Number(amount) > 0 ? Number(total) / Number(amount) : null
  const title = strings.rateTitle(currencySymbol(to))

  const done = () => {
    onDone(typedRate, remember)
    onClose()
  }

  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{title}</h2>
      <input
        className={cn(AMOUNT, 'min-h-14 rounded-[1.125rem] border-0 bg-glass px-4 text-[1.75rem] text-text caret-accent shadow-[var(--glass-well),0_0_0_2px_var(--accent)] outline-none placeholder:font-text placeholder:text-[1.0625rem] placeholder:font-body placeholder:text-muted disabled:opacity-50')}
        inputMode="decimal"
        autoComplete="off"
        autoFocus
        aria-label={strings.rateTotal(currencySymbol(to))}
        placeholder={strings.rateTotal(currencySymbol(to))}
        disabled={amount === null}
        value={totalText}
        onChange={(event) => setTotalText(event.target.value)}
      />
      <p className="m-0 flex min-h-13 items-center gap-2.5 rounded-[1.125rem] bg-[color-mix(in_srgb,var(--accent)_16%,var(--glass-fill))] px-4 text-sm text-muted shadow-[inset_0_1px_0_var(--glass-rim),inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_35%,transparent)] [&>svg]:size-[1.125rem] [&>svg]:flex-none [&>svg]:text-accent" role="status">
        <SwapIcon />
        <span className="flex-1">{strings.rateResult}</span>
        <b className={cn(AMOUNT, 'text-[1.0625rem] font-action text-accent')}>{typedRate === null ? `1 ${currencySymbol(from)} = ${RATE_PENDING} ${currencySymbol(to)}` : rateText(typedRate, from, to, language)}</b>
      </p>
      {custom && <button type="button" className={LINK_BUTTON} onClick={() => { onReset(); onClose() }}>{strings.rateReset}</button>}
      <div className="flex items-center justify-between gap-4 py-3">
        <span>{strings.rateRemember(currencySymbol(from))}</span>
        <Switch checked={remember} label={strings.rateRemember(currencySymbol(from))} onChange={setRemember} />
      </div>
      <Button disabled={typedRate === null} onClick={done}>{strings.done}</Button>
    </Sheet>
  )
}
