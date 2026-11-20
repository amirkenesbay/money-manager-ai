import { useState } from 'react'
import { motion } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { serverMessage } from '../api/client'
import { currencySymbol, formatMoney, toIsoDate } from '../format'
import { AmountPad } from '../operation/AmountPad'
import { amountOfExpression, displayExpression } from '../operation/calc'
import { CalendarSheet } from '../operation/CalendarSheet'
import { dateChipLabel, quickDateOptions } from '../operation/dateChip'
import { CommentField, DateSheet } from '../operation/FormSheets'
import { applyPadKey, type PadKey } from '../operation/padKeys'
import { SNAPPY_SPRING } from '../ui/motion'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { GlassIcon } from '../ui/GlassIcon'
import { CloseIcon, PencilIcon, SwapIcon, SwapVerticalIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { AccountIcon } from './AccountIcon'
import { AccountPickerSheet } from './AccountPickerSheet'
import { shapeOf, tintOf } from './accountLook'
import { createTransfer } from './accountsApi'
import { type Owners, useOwners } from './owners'
import { useAccounts } from './useAccounts'
import { Chip } from '../ui/Chip'
import { BAR_CHIP, ICON_CHIP, ICON_CHIP_ON } from '../ui/chipStyles'
import { cn } from '../ui/cn'
import { BAR_AFTER_ENTRY, ENTRY, ENTRY_AMOUNT, ENTRY_AMOUNT_ROW, ENTRY_BALANCE, ENTRY_BAR, ENTRY_CURRENCY, ENTRY_FIGURE, ENTRY_HEAD, FORM_KEYPAD } from '../operation/operationStyles'
import { ROW, ROW_MAIN, ROW_NAME, ROW_NOTE, ROW_SUM, SPACER } from './accountStyles'
import { AMOUNT, ERROR_TEXT, SHEET_TITLE } from '../ui/textStyles'
import { playHaptic, selectionTick } from '../telegram/haptics'

const SKELETON_ROWS = 2
const HALF_TURN_DEG = 180

type TransferSheet = 'from' | 'to' | 'date' | 'calendar' | 'note'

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
  return (
    <>
      <ScreenHeader title={strings.accountTransfer} onBack={onBack} />
      {accounts.state.status === 'loading' && <SkeletonRows count={SKELETON_ROWS} />}
      {accounts.state.status === 'error' && <LoadError message={accounts.state.message} onRetry={accounts.reload} />}
      {accounts.state.status === 'ready' && (
        <TransferFields group={group} owners={owners} language={language} overview={accounts.state.data} initialFromId={initialFromId} initialToId={initialToId} initialAmount={initialAmount} onExit={onExit} onDone={onDone} />
      )}
    </>
  )
}

function TransferFields({ group, owners, language, overview, initialFromId, initialToId, initialAmount, onExit, onDone }: {
  group: Group
  owners: Owners | null
  language: string
  overview: AccountsOverview
  initialFromId: string | null
  initialToId: string | null
  initialAmount: string
  onExit: () => void
  onDone: (detail: string) => void
}) {
  const list = overview.accounts
  const [fromId, setFromId] = useState<string | null>(() => initialFromId ?? overview.lastUsedAccountId ?? list[0]?.id ?? null)
  const [toId, setToId] = useState<string | null>(() => (initialToId !== fromId ? initialToId : null) ?? list.find((account) => account.id !== fromId)?.id ?? null)
  const [text, setText] = useState(initialAmount)
  const [date, setDate] = useState(() => toIsoDate(new Date()))
  const [sheet, setSheet] = useState<TransferSheet | null>(null)
  const [note, setNote] = useState('')
  const [swaps, setSwaps] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const from = list.find((account) => account.id === fromId) ?? null
  const to = list.find((account) => account.id === toId) ?? null
  const amount = amountOfExpression(text)
  const quickDates = quickDateOptions()
  const money = (value: number | string) => formatMoney(String(value), group.currency, language)
  const moved = amount === null ? 0 : Number(amount)

  const swap = () => {
    setFromId(toId)
    setToId(fromId)
    setSwaps((count) => count + 1)
  }

  const pickFrom = (account: Account) => {
    setFromId(account.id)
    if (account.id === toId) setToId(fromId)
    setSheet(null)
  }

  const save = async () => {
    if (!from || !to || amount === null) return
    setSaving(true)
    setError(null)
    try {
      await createTransfer(group.id, { fromAccountId: from.id, toAccountId: to.id, amount, date, note: note.trim() || null })
      playHaptic('liquidMerge')
      onDone(`${from.name} → ${to.name}, ${money(amount)}`)
    } catch (failure) {
      setError(serverMessage(failure) ?? strings.saveFailed)
      setSaving(false)
    }
  }

  return (
    <>
      <div className={ENTRY} data-entry>
        <div className={ENTRY_HEAD}>
          <span className={ENTRY_BALANCE}><GlassIcon kind="wallet" size="sm" className="rounded-full" /><span className={AMOUNT}>{money(overview.total)}</span></span>
          <Chip className="ml-auto" aria-label={`${strings.dateLabel}: ${dateChipLabel(date, quickDates, language)}`} onClick={() => setSheet('date')}>{dateChipLabel(date, quickDates, language)}</Chip>
        </div>
        <span className={SPACER} />
        <div className={ENTRY_FIGURE}>
          <span className={ENTRY_AMOUNT_ROW}>
            <span className={cn(ENTRY_AMOUNT, 'font-hero')} aria-label={strings.amountLabel}>{displayExpression(text) || '0'}</span>
            <span className={ENTRY_CURRENCY} aria-hidden="true">{currencySymbol(group.currency)}</span>
          </span>
        </div>
        <div className="glass relative rounded-[20px] p-1">
          <RouteRow key={from?.id ?? strings.accountFrom} account={from} label={strings.accountFrom} after={from ? money(Number(from.balance) - moved) : null} money={money} onClick={() => setSheet('from')} />
          <RouteRow key={to?.id ?? strings.accountTo} account={to} label={strings.accountTo} after={to ? money(Number(to.balance) + moved) : null} up money={money} onClick={() => setSheet('to')} />
          <motion.button type="button" className="pressable absolute top-1/2 right-3 z-2 mt-[calc(var(--touch)/-2)] grid size-touch place-items-center rounded-full border-0 bg-glass-strong text-text shadow-glass-sm press-well" aria-label={strings.accountSwap} animate={{ rotate: swaps * HALF_TURN_DEG }} transition={SNAPPY_SPRING} onClick={swap}><SwapVerticalIcon /></motion.button>
        </div>
        <div className={ENTRY_BAR}>
          <Chip className={cn(BAR_CHIP, 'font-semibold')} aria-label={strings.accountTransferExit} onClick={onExit}><SwapIcon />{strings.accountTransfer}<CloseIcon /></Chip>
          <Chip className={cn(ICON_CHIP, note.trim() && ICON_CHIP_ON)} aria-label={strings.commentLabel} onClick={() => setSheet('note')}><PencilIcon /></Chip>
        </div>
        {error && <p className={ERROR_TEXT} role="alert">{error}</p>}
      </div>
      <BottomBar className={BAR_AFTER_ENTRY}>
        <div className={FORM_KEYPAD}>
          <AmountPad onPress={(key: PadKey) => setText((current) => applyPadKey(current, key))} />
          <Button disabled={!from || !to || amount === null || saving} onClick={save}>{saving ? strings.saving : strings.accountTransferButton}</Button>
        </div>
      </BottomBar>
      {(sheet === 'from' || sheet === 'to') && (
        <AccountPickerSheet
          title={sheet === 'from' ? strings.accountFrom : strings.accountTo}
          accounts={list}
          owners={owners}
          selectedId={sheet === 'from' ? fromId : toId}
          excludedId={sheet === 'to' ? fromId : undefined}
          currency={group.currency}
          language={language}
          onPick={(account) => {
            selectionTick()
            if (sheet === 'from') pickFrom(account)
            else {
              setToId(account.id)
              setSheet(null)
            }
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'note' && (
        <Sheet label={strings.commentLabel} onClose={() => setSheet(null)}>
          <h2 className={SHEET_TITLE}>{strings.commentLabel}</h2>
          <CommentField value={note} onChange={setNote} />
          <Button onClick={() => setSheet(null)}>{strings.done}</Button>
        </Sheet>
      )}
      {sheet === 'date' && <DateSheet value={date} quickDates={quickDates} onPick={setDate} onOpenCalendar={() => setSheet('calendar')} onClose={() => setSheet(null)} />}
      {sheet === 'calendar' && <CalendarSheet value={date} max={quickDates[0]} language={language} onPick={(picked) => { setDate(picked); setSheet(null) }} onClose={() => setSheet(null)} />}
    </>
  )
}

function RouteRow({ account, label, after, up = false, money, onClick }: {
  account: Account | null
  label: string
  after: string | null
  up?: boolean
  money: (value: number | string) => string
  onClick: () => void
}) {
  return (
    <motion.button type="button" layout transition={SNAPPY_SPRING} className={cn(ROW, 'min-h-[60px] pr-14')} onClick={onClick}>
      {account && <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} />}
      <span className={ROW_MAIN}>
        <span className={ROW_NAME}>{account?.name ?? label}</span>
        <span className={ROW_NOTE}>{label}</span>
      </span>
      {account && (
        <span className={ROW_SUM}>
          {money(account.balance)}
          {after && <small className={cn('block text-xs font-medium', up ? 'text-accent' : 'text-muted')}>{strings.accountWillBe(after)}</small>}
        </span>
      )}
    </motion.button>
  )
}
