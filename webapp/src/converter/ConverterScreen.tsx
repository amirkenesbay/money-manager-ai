import { useCallback, useState } from 'react'
import { useFitText } from '../ui/useFitText'
import type { Currency, Group } from '../api/types'
import { useAsync } from '../api/useAsync'
import { currencySymbol, formatMoney, toIsoDate } from '../format'
import { CurrencyChoices } from '../groups/CurrencyChoices'
import { AmountPad } from '../operation/AmountPad'
import { applyPadKey, type PadKey } from '../operation/padKeys'
import { amountOfExpression, displayExpression } from '../operation/calc'
import { convertAmount, rateText } from '../operation/foreign'
import { fetchRate } from '../operations/operationsApi'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ChevronDownIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Sheet } from '../ui/Sheet'
import { saveCurrencies, savedCurrencies } from './converterCurrencies'
import { Chip } from '../ui/Chip'
import { BAR_AFTER_ENTRY, FORM_KEYPAD } from '../operation/operationStyles'
import { AMOUNT, CAPTION, SHEET_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { ICON_CIRCLE, ROWS, ROW_BUTTON, ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'
import { selectionTick, tapImpact } from '../telegram/haptics'

const START_AMOUNT = '100'

type Picking = 'base' | 'add'

export function ConverterScreen({ group, language, onBack, onRecord }: {
  group: Group
  language: string
  onBack: () => void
  onRecord: (currency: Currency, amount: string) => void
}) {
  const [currencies, setCurrencies] = useState(() => savedCurrencies(group.currency))
  const [base, setBase] = useState<Currency>(() => currencies.find((currency) => currency !== group.currency) ?? group.currency)
  const [amountText, setAmountText] = useState(START_AMOUNT)
  const [picking, setPicking] = useState<Picking | null>(null)
  const targets = currencies.filter((currency) => currency !== base)
  const amount = amountOfExpression(amountText)
  const rates = useRates(base, targets)
  const shownAmount = displayExpression(amountText) || '0'
  const amountRef = useFitText<HTMLOutputElement>(shownAmount)

  const remember = (next: Currency[]) => {
    setCurrencies(next)
    saveCurrencies(next.filter((currency) => currency !== group.currency))
  }

  const makeBase = (currency: Currency, converted: string | null) => {
    if (!currencies.includes(currency)) remember([...currencies, currency])
    setBase(currency)
    if (converted !== null) setAmountText(converted)
  }

  const pick = (currency: Currency) => {
    selectionTick()
    if (picking === 'base') makeBase(currency, null)
    else remember([...currencies, currency])
    setPicking(null)
  }

  const press = (key: PadKey) => setAmountText((current) => applyPadKey(current, key))

  return (
    <>
      <ScreenHeader title={strings.converterTitle} onBack={onBack} action={<Chip onClick={() => { tapImpact(); setPicking('add') }}>{strings.converterAdd}</Chip>} />
      <div className="flex flex-col items-center gap-1 pt-6 pb-3">
        <span className="flex max-w-full items-baseline justify-center gap-[0.35rem]">
          <output ref={amountRef} className={cn(AMOUNT, 'font-hero min-w-[1ch] max-w-full overflow-hidden border-0 bg-transparent p-0 text-center text-[calc(3.5rem*var(--fit-scale,1))] leading-[1.1] tracking-[-0.04em] text-text caret-accent data-clipped:mask-fade-start')} aria-label={strings.amountLabel}>{shownAmount}</output>
          <button type="button" className="pressable flex-none cursor-pointer rounded-pill border border-line bg-glass px-[0.6rem] py-[0.2rem] font-num text-[1.5rem] text-muted shadow-glass-sm backdrop-glass press-well" aria-label={`${strings.currencyFieldLabel}: ${base}`} onClick={() => setPicking('base')}>
            {currencySymbol(base)} <ChevronDownIcon />
          </button>
        </span>
      </div>
      <ul className={ROWS}>
        {targets.map((currency) => {
          const rate = rates?.[currency] ?? null
          const converted = amount !== null && rate !== null ? convertAmount(amount, rate) : null
          return (
            <li key={currency}>
              <button type="button" className={ROW_BUTTON} onClick={() => { tapImpact(); makeBase(currency, converted) }}>
                <span className={ICON_CIRCLE} aria-hidden="true">{currencySymbol(currency)}</span>
                <span className={ROW_MAIN}>
                  <span className={ROW_TITLE}>{strings.currencyName(currency)}</span>
                  <span className={CAPTION}>{rateCaption(rate, rates === null, base, currency, language)}</span>
                </span>
                <span className={cn(AMOUNT, 'text-md')}>{converted === null ? '—' : formatMoney(converted, currency, language)}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <BottomBar className={BAR_AFTER_ENTRY}>
        <div className={FORM_KEYPAD}>
          <AmountPad onPress={press} />
          <Button disabled={amount === null} onClick={() => amount !== null && onRecord(base, amount)}>
            {amount === null ? strings.converterRecord : strings.recordAmount(formatMoney(amount, base, language))}
          </Button>
        </div>
      </BottomBar>

      {picking && (
        <Sheet label={strings.currencyFieldLabel} onClose={() => setPicking(null)}>
          <h2 className={SHEET_TITLE}>{strings.currencyFieldLabel}</h2>
          <CurrencyChoices value={picking === 'base' ? base : group.currency} onChange={pick} />
        </Sheet>
      )}
    </>
  )
}

function rateCaption(rate: number | null, loading: boolean, base: Currency, target: Currency, language: string): string {
  if (rate !== null) return rateText(rate, base, target, language)
  return loading ? strings.rateLoading : strings.converterNoRate
}

function useRates(base: Currency, targets: Currency[]): Partial<Record<Currency, number>> | null {
  const key = targets.join()
  const load = useCallback(
    async (signal: AbortSignal) => {
      const today = toIsoDate(new Date())
      const entries = await Promise.all(key.split(',').filter(Boolean).map(async (target) => {
        const rate = await fetchRate(base, target as Currency, today, signal).catch(() => null)
        return [target, rate === null ? null : Number(rate.rate)] as const
      }))
      return Object.fromEntries(entries.filter(([, rate]) => rate !== null)) as Partial<Record<Currency, number>>
    },
    [base, key],
  )
  const { state } = useAsync(load)
  return state.status === 'ready' ? state.data : null
}
