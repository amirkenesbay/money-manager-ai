import { type CSSProperties, useState } from 'react'
import { motion } from 'motion/react'
import type { Account, AccountKind, Currency } from '../api/types'
import { formatCurrentMonth, formatMoney } from '../format'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ConfirmSheet } from '../ui/ConfirmSheet'
import { NameField } from '../ui/NameField'
import { Sheet } from '../ui/Sheet'
import { useSubmit } from '../ui/useSubmit'
import { AccountIcon } from './AccountIcon'
import { type AccountChange, accountToast } from './accountChange'
import { ACCOUNT_KINDS, type Bank, isCashBank, kindShape, PALETTE, type PresetBank, tintOf } from './accountLook'
import { accountCaption, MAX_NAME_LENGTH } from './accountNaming'
import { type AccountInput, deleteAccount, updateAccount } from './accountsApi'
import { AccountLimitRows } from './AccountLimitRows'
import { AmountScreen } from './AmountScreen'
import { AmountSubject } from './AmountSubject'
import { BankPicker } from './BankPicker'
import { LimitAmountScreen } from './LimitAmountScreen'
import { type Owners } from './owners'
import { useAccountLimit } from './useAccountLimit'
import { cn } from '../ui/cn'
import { RING } from './accountStyles'
import { FIELD_LABEL } from '../ui/fieldStyles'
import { ERROR_TEXT, HINT, SHEET_TITLE } from '../ui/textStyles'
import { AmountRow, OwnerChoice } from './AccountSheetParts'
import { selectionTick } from '../telegram/haptics'

type AmountField = 'balance' | 'limit' | 'monthlyLimit'

function inputOf(account: Account): AccountInput {
  return { name: account.name, bank: account.bank, kind: account.kind, color: account.color, ownerId: account.ownerId, initialBalance: account.initialBalance, creditLimit: account.creditLimit }
}

export function AccountSheet({ groupId, banks, owners, account, currency, language, onDone, onClose }: {
  groupId: string
  banks: Bank[]
  owners: Owners | null
  account: Account
  currency: Currency
  language: string
  onDone: (change: AccountChange) => void
  onClose: () => void
}) {
  const [input, setInput] = useState<AccountInput>(() => inputOf(account))
  const kindKick = useLiquidKick(input.kind)
  const colorKick = useLiquidKick(input.color)
  const [amountField, setAmountField] = useState<AmountField | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const submit = useSubmit()
  const limits = useAccountLimit(groupId, account, onDone)
  const credit = input.kind === 'CREDIT'
  const debt = Math.max(0, -Number(input.initialBalance))
  const valid = input.bank.trim() !== ''
  const name = input.name.trim() || strings.accountKind(input.kind)
  const change = (patch: Partial<AccountInput>) => setInput((current) => ({ ...current, ...patch }))

  const pickBank = (preset: PresetBank) => change({ bank: preset.bank, color: preset.color })

  const pickKind = (kind: AccountKind) => change({ kind, creditLimit: kind === 'CREDIT' ? input.creditLimit : null, initialBalance: kind === 'CREDIT' || input.kind === 'CREDIT' ? '0' : input.initialBalance })

  const setAmount = (value: string) => {
    if (amountField === 'limit') change({ creditLimit: Number(value) > 0 ? value : null })
    else change({ initialBalance: credit ? String(-Number(value)) : value })
    setAmountField(null)
  }

  const save = async () => {
    const result = await submit.run(() => updateAccount(groupId, account.id, { ...input, name, bank: input.bank.trim() }), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: accountToast(strings.accountSaved, 'changed', name) })
  }

  if (amountField === 'monthlyLimit') {
    return <LimitAmountScreen groupId={groupId} account={account} currency={currency} language={language} onDone={onDone} onBack={() => setAmountField(null)} />
  }

  if (amountField) {
    return (
      <AmountScreen
        title={amountField === 'limit' ? strings.accountLimitLabel : credit ? strings.accountDebtLabel : strings.accountNowLabel}
        initial={amountField === 'limit' ? input.creditLimit ?? '0' : String(credit ? debt : input.initialBalance)}
        currency={currency}
        language={language}
        onDone={setAmount}
        onBack={() => setAmountField(null)}
      >
        <AmountSubject shape={isCashBank(input.bank) ? 'cash' : kindShape(input.kind)} tint={tintOf(input.color)} bank={input.bank} name={name} caption={accountCaption(input.bank, input.kind)} />
      </AmountScreen>
    )
  }

  const money = (value: string | number) => formatMoney(String(value), currency, language)
  const error = submit.error ?? limits.error
  return (
    <Sheet label={strings.accountEditTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.accountEditTitle}</h2>
      <NameField label={strings.accountNameLabel} value={input.name} placeholder={strings.accountKind(input.kind)} maxLength={MAX_NAME_LENGTH} error={null} onChange={(next) => change({ name: next })} />
      {owners && <OwnerChoice owners={owners} value={input.ownerId} onChange={(ownerId) => change({ ownerId })} />}
      <span className={FIELD_LABEL}>{strings.accountBankLabel}</span>
      <BankPicker banks={banks} currency={currency} value={input.bank} onPick={pickBank} onType={(bank) => change({ bank })} />
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={strings.accountBankLabel}>
        {ACCOUNT_KINDS.map((kind) => (
          <button key={kind} type="button" role="radio" aria-checked={input.kind === kind} className={cn('glass pressable relative flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-[20px] text-md font-medium text-muted', input.kind === kind && 'font-semibold text-text')} onClick={() => { selectionTick(); pickKind(kind) }}>
            {input.kind === kind && <motion.span layoutId="acc-kind-ring" className={cn(RING, kindKick)} transition={LIQUID_SPRING} />}
            <AccountIcon shape={kindShape(kind)} tint={tintOf(input.color)} />
            {strings.accountKind(kind)}
          </button>
        ))}
      </div>
      <span className={FIELD_LABEL}>{strings.accountColorLabel}</span>
      <div className="flex justify-between px-0.5 py-1" role="radiogroup" aria-label={strings.accountColorLabel}>
        {PALETTE.map((color, index) => (
          <button key={color} type="button" role="radio" aria-checked={input.color === color} aria-label={strings.accountColorName(index)} className="pressable relative size-touch rounded-full border-0 bg-transparent bg-[radial-gradient(circle,var(--t)_0_15px,transparent_16px)] p-0" style={{ '--t': tintOf(color) } as CSSProperties} onClick={() => { selectionTick(); change({ color }) }}>
            {input.color === color && <motion.span layoutId="acc-color-ring" className={cn('pointer-events-none absolute inset-[3px] rounded-full border-[2.5px] border-accent', colorKick)} transition={LIQUID_SPRING} />}
          </button>
        ))}
      </div>
      <AmountRow label={credit ? strings.accountDebtLabel : strings.accountNowLabel} value={money(credit ? debt : input.initialBalance)} onClick={() => setAmountField('balance')} />
      <AccountLimitRows account={account} month={formatCurrentMonth(language)} money={money} disabled={limits.pending} onEdit={() => setAmountField('monthlyLimit')} onRemove={() => void limits.save(null)} />
      {credit && <AmountRow label={strings.accountLimitLabel} value={input.creditLimit ? money(input.creditLimit) : '—'} onClick={() => setAmountField('limit')} />}
      {error && <p className={ERROR_TEXT} role="alert">{error.message}</p>}
      <Button disabled={!valid || submit.pending} onClick={save}>{submit.pending ? strings.saving : strings.save}</Button>
      <Button variant="secondary" className="text-negative" disabled={submit.pending} onClick={() => setConfirmingDelete(true)}>{strings.accountDelete}</Button>
      {confirmingDelete && (
        <ConfirmSheet title={strings.accountDelete} confirmLabel={strings.delete} onConfirm={() => deleteAccount(groupId, account.id)}
          onDone={() => onDone({ overview: null, toast: accountToast(strings.accountDeleted, 'deleted', account.name) })} onClose={() => setConfirmingDelete(false)}>
          <p className={HINT}>{strings.accountDeleteHint}</p>
        </ConfirmSheet>
      )}
    </Sheet>
  )
}
