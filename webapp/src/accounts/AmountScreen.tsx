import type { ReactNode } from 'react'
import type { Currency } from '../api/types'
import { AmountPad } from '../operation/AmountPad'
import { displayExpression, hasOperator } from '../operation/calc'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { FORM_KEYPAD } from '../operation/operationStyles'
import { SPACER } from './accountStyles'
import { AmountReadout } from './AmountReadout'
import { useAmountText } from './useAmountText'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { SCREEN } from '../ui/styles'

export function AmountScreen({ title, initial, currency, language, caption, doneLabel = strings.accountDone, note, tool, children, onDone, onBack }: {
  title: string
  initial: string
  currency: Currency
  language: string
  caption?: string
  doneLabel?: string
  note?: (amount: string | null) => ReactNode
  tool?: (setAmount: (amount: string) => void) => ReactNode
  children: ReactNode
  onDone: (amount: string) => void
  onBack: () => void
}) {
  const { text, amount, press, set } = useAmountText(initial)
  return (
    <div className={cn(SCREEN, 'fixed inset-0 z-60 bg-bg')} data-screen role="dialog" aria-modal="true" aria-label={title}>
      <ScreenHeader title={title} onBack={onBack} />
      <div className="flex flex-col items-center gap-1.5 [&_b]:text-[1.1875rem] [&_b]:font-semibold">{children}</div>
      <span className={SPACER} />
      <div className="flex flex-col items-end gap-0.5 px-1">
        {caption && <span className={CAPTION}>{caption}</span>}
        {hasOperator(text) && <span className={cn(AMOUNT, 'text-[1.0625rem] text-muted')}>{displayExpression(text)}</span>}
        <AmountReadout text={text} currency={currency} language={language} className="text-[3.25rem] tracking-[-0.02em]" />
      </div>
      {(tool || note) && (
        <div className="flex min-h-touch items-center gap-2 px-1">
          {tool?.(set)}
          <span className={SPACER} />
          {note?.(amount)}
        </div>
      )}
      <div className={FORM_KEYPAD}>
        <AmountPad onPress={press} />
        <Button disabled={amount === null} onClick={() => amount !== null && onDone(amount)}>{doneLabel}</Button>
      </div>
    </div>
  )
}
