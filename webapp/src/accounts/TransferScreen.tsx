import { useState } from 'react'
import type { AccountsOverview, Group } from '../api/types'
import { formatNumber } from '../format'
import { AmountPad } from '../operation/AmountPad'
import { dateChipLabel, quickDateOptions } from '../operation/dateChip'
import { BAR_AFTER_ENTRY, FORM_KEYPAD } from '../operation/operationStyles'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { ICON_CHIP, ICON_CHIP_ON } from '../ui/chipStyles'
import { cn } from '../ui/cn'
import { CloseIcon, PencilIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { ERROR_TEXT } from '../ui/textStyles'
import { AmountReadout } from './AmountReadout'
import { type Owners, useOwners } from './owners'
import { TransferRoute } from './TransferRoute'
import { type TransferSheet, TransferSheets } from './TransferSheets'
import { unitAmounts } from './unitAmounts'
import { useAccounts } from './useAccounts'
import { type TransferStart, useTransferForm } from './useTransferForm'

const SKELETON_ROWS = 2
const QUICK_UNITS = [20, 100, 200]
const KEYPAD_RESERVE = '[--entry-reserve:34rem]'

export function TransferScreen({ group, userId, language, initialFromId, initialToId = null, initialAmount, onBack, onExit, onDone }: {
  group: Group
  userId: number
  language: string
  initialFromId: string | null
  initialToId?: string | null
  initialAmount: string
  onBack: () => void
  onExit: () => void
  onDone: (detail: string) => void
}) {
  const accounts = useAccounts(group.id)
  const owners = useOwners(group, userId)
  if (accounts.state.status === 'ready') {
    return (
      <TransferFields group={group} owners={owners} language={language} overview={accounts.state.data} start={{ fromId: initialFromId, toId: initialToId, amount: initialAmount }} onBack={onBack} onExit={onExit} onDone={onDone} />
    )
  }
  return (
    <>
      <ScreenHeader title={strings.accountTransfer} onBack={onBack} />
      {accounts.state.status === 'loading' && <SkeletonRows count={SKELETON_ROWS} />}
      {accounts.state.status === 'error' && <LoadError message={accounts.state.message} onRetry={accounts.reload} />}
    </>
  )
}

function TransferFields({ group, owners, language, overview, start, onBack, onExit, onDone }: {
  group: Group
  owners: Owners | null
  language: string
  overview: AccountsOverview
  start: TransferStart
  onBack: () => void
  onExit: () => void
  onDone: (detail: string) => void
}) {
  const form = useTransferForm({ group, language, overview, start, onDone })
  const [sheet, setSheet] = useState<TransferSheet | null>(null)
  const quickDates = quickDateOptions()
  const moved = form.amount === null ? 0 : Number(form.amount)
  const dateLabel = dateChipLabel(form.date, quickDates, language)
  const headerActions = (
    <span className="flex items-center gap-2">
      <Chip className={cn(ICON_CHIP, form.note.trim() && ICON_CHIP_ON)} aria-label={strings.commentLabel} onClick={() => setSheet('note')}><PencilIcon /></Chip>
      <Chip aria-label={`${strings.dateLabel}: ${dateLabel}`} onClick={() => setSheet('date')}>{dateLabel}</Chip>
    </span>
  )
  return (
    <>
      <ScreenHeader title={strings.accountTransfer} onBack={onBack} action={headerActions} />
      <TransferRoute from={form.from} to={form.to} fromAfter={form.from && moved > 0 ? form.money(Number(form.from.balance) - moved) : null} toAfter={form.to && moved > 0 ? form.money(Number(form.to.balance) + moved) : null}
        swaps={form.swaps} streaming={moved > 0} sending={form.sending} money={form.money} onSwap={form.swap} onPickFrom={() => setSheet('from')} onPickTo={() => setSheet('to')} />
      <div className="flex justify-end">
        <AmountReadout text={form.entry.text} currency={group.currency} language={language} className={cn('text-[3.125rem] font-bold tracking-[-0.02em]', moved === 0 && 'text-muted')} />
      </div>
      <div className="flex items-center gap-2">
        {unitAmounts(group.currency, QUICK_UNITS).map((value) => (
          <Chip key={value} className="font-semibold text-accent" onClick={() => { selectionTick(); form.entry.set(String(value)) }}>{formatNumber(String(value), language)}</Chip>
        ))}
        <Chip className="ml-auto" aria-label={strings.accountTransferExit} onClick={onExit}><CloseIcon /></Chip>
      </div>
      {form.error && <p className={ERROR_TEXT} role="alert">{form.error}</p>}
      <BottomBar className={cn(BAR_AFTER_ENTRY, KEYPAD_RESERVE)}>
        <div className={FORM_KEYPAD}>
          <AmountPad onPress={form.entry.press} />
          <Button disabled={!form.from || !form.to || form.amount === null || form.saving} onClick={form.save}>
            {form.saving && !form.sending ? strings.saving : moved > 0 ? strings.accountTransferAmount(form.money(moved)) : strings.accountTransferButton}
          </Button>
        </div>
      </BottomBar>
      <TransferSheets sheet={sheet} form={form} owners={owners} currency={group.currency} language={language} quickDates={quickDates} onOpen={setSheet} onClose={() => setSheet(null)} />
    </>
  )
}
