import { type CSSProperties, type ReactNode, useState } from 'react'
import { motion } from 'motion/react'
import type { Account, AccountColor, AccountKind, AccountsOverview, Currency } from '../api/types'
import { formatCurrentMonth, formatMoney } from '../format'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { NameField } from '../ui/NameField'
import { Sheet } from '../ui/Sheet'
import { useSubmit } from '../ui/useSubmit'
import { AccountIcon } from './AccountIcon'
import { ACCOUNT_KINDS, type Bank, isCashBank, kindShape, PALETTE, type PresetBank, tintOf } from './accountLook'
import { type AccountInput, createAccount, deleteAccount, setAccountLimit, updateAccount } from './accountsApi'
import { AccountLimitRows } from './AccountLimitRows'
import { AmountScreen } from './AmountScreen'
import { type OwnerId, type Owners } from './owners'
import { cn } from '../ui/cn'
import { BANK_ADD, RING } from './accountStyles'
import { FIELD_LABEL } from '../ui/fieldStyles'
import { CAPTION, ERROR_TEXT, SHEET_TITLE } from '../ui/textStyles'
import { BankChoice, AmountRow, OwnerChoice } from './AccountSheetParts'
import type { CatalogBank } from './banks/bankCatalog'
import { catalogBankOf } from './banks/bankLogos'
import { findStackOf, homeBanksOf } from './banks/bankRegions'
import { BankSearch } from './banks/BankSearch'
import { selectionTick } from '../telegram/haptics'

const MAX_NAME_LENGTH = 30
const DEFAULT_COLOR: AccountColor = 'GREEN'
const CASH_COLOR: AccountColor = 'ORANGE'

type AmountField = 'balance' | 'limit' | 'monthlyLimit'

export interface AccountSheetResult {
  overview: AccountsOverview | null
  toast: string
}

function presetsOf(banks: Bank[], currency: Currency): PresetBank[] {
  const existing = banks.map((bank) => ({ bank: bank.name, color: bank.color }))
  const home = homeBanksOf(currency).map((bank) => ({ bank: bank.name, color: bank.color }))
  const all = [...existing, ...home, { bank: strings.accountCash, color: CASH_COLOR }]
  return all.filter((preset, index) => all.findIndex((other) => other.bank === preset.bank) === index)
}

function withPicked(presets: PresetBank[], bank: string): PresetBank[] {
  const picked = catalogBankOf(bank)
  if (!picked || presets.some((preset) => preset.bank === bank)) return presets
  return [{ bank, color: picked.color }, ...presets]
}

function startingInput(account: Account | null, bank: PresetBank | null, ownerId: OwnerId): AccountInput {
  if (account) return { name: account.name, bank: account.bank, kind: account.kind, color: account.color, ownerId: account.ownerId, initialBalance: account.initialBalance, creditLimit: account.creditLimit }
  return { name: '', bank: bank?.bank ?? '', kind: 'CARD', color: bank?.color ?? DEFAULT_COLOR, ownerId, initialBalance: '0', creditLimit: null }
}

export function AccountSheet({ groupId, banks, owners, account, initialBank, currency, language, onDone, onClose }: {
  groupId: string
  banks: Bank[]
  owners: Owners | null
  account: Account | null
  initialBank: string | null
  currency: Currency
  language: string
  onDone: (result: AccountSheetResult) => void
  onClose: () => void
}) {
  const basePresets = presetsOf(banks, currency)
  const [input, setInput] = useState<AccountInput>(() => startingInput(account, basePresets.find((preset) => preset.bank === initialBank) ?? basePresets[0] ?? null, owners?.userId ?? null))
  const kindKick = useLiquidKick(input.kind)
  const colorKick = useLiquidKick(input.color)
  const presets = withPicked(basePresets, input.bank)
  const [customBank, setCustomBank] = useState(() => !presets.some((preset) => preset.bank === input.bank))
  const [amountField, setAmountField] = useState<AmountField | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const submit = useSubmit()
  const credit = input.kind === 'CREDIT'
  const debt = Math.max(0, -Number(input.initialBalance))
  const valid = input.bank.trim() !== ''
  const name = input.name.trim() || strings.accountKind(input.kind)
  const change = (patch: Partial<AccountInput>) => setInput((current) => ({ ...current, ...patch }))

  const pickBank = (preset: PresetBank) => {
    setCustomBank(false)
    change({ bank: preset.bank, color: preset.color })
  }

  const pickCatalogBank = (bank: CatalogBank) => pickBank({ bank: bank.name, color: bank.color })

  const pickKind = (kind: AccountKind) => change({ kind, creditLimit: kind === 'CREDIT' ? input.creditLimit : null, initialBalance: kind === 'CREDIT' || input.kind === 'CREDIT' ? '0' : input.initialBalance })

  const saveLimit = async (limit: number | null) => {
    if (!account) return
    setAmountField(null)
    const result = await submit.run(() => setAccountLimit(groupId, account.id, limit), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: limit === null ? strings.limitRemoved : strings.limitSaved })
  }

  const setAmount = (value: string) => {
    if (amountField === 'monthlyLimit') {
      void saveLimit(Number(value) > 0 ? Number(value) : null)
      return
    }
    if (amountField === 'limit') change({ creditLimit: Number(value) > 0 ? value : null })
    else change({ initialBalance: credit ? String(-Number(value)) : value })
    setAmountField(null)
  }

  const save = async () => {
    const payload = { ...input, name, bank: input.bank.trim() }
    const result = await submit.run(() => (account ? updateAccount(groupId, account.id, payload) : createAccount(groupId, payload)), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: account ? strings.accountSaved : strings.accountCreated })
  }

  const remove = async () => {
    if (!account) return
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    const result = await submit.run(() => deleteAccount(groupId, account.id), strings.saveFailed)
    if (result.ok) onDone({ overview: null, toast: strings.accountDeleted })
  }

  const amountScreens: Record<AmountField, { title: string; initial: string; note?: () => ReactNode }> = {
    balance: { title: credit ? strings.accountDebtLabel : strings.accountNowLabel, initial: String(credit ? debt : input.initialBalance) },
    limit: { title: strings.accountLimitLabel, initial: input.creditLimit ?? '0' },
    monthlyLimit: {
      title: strings.limitScreenTitle(name),
      initial: account?.monthlyLimit ?? '0',
      note: account && Number(account.previousMonthSpent) > 0 ? () => <span className={CAPTION}>{strings.limitPreviousMonth(formatMoney(account.previousMonthSpent, currency, language))}</span> : undefined,
    },
  }

  if (amountField) {
    const amountScreen = amountScreens[amountField]
    return (
      <AmountScreen
        title={amountScreen.title}
        initial={amountScreen.initial}
        currency={currency}
        language={language}
        note={amountScreen.note}
        onDone={setAmount}
        onBack={() => setAmountField(null)}
      >
        <AccountIcon shape={isCashBank(input.bank) ? 'cash' : kindShape(input.kind)} tint={tintOf(input.color)} bank={input.bank} size="big" />
        <b>{name}</b>
        <span className={CAPTION}>{`${input.bank}, ${strings.accountKind(input.kind).toLowerCase()}`}</span>
      </AmountScreen>
    )
  }

  const title = account ? strings.accountEditTitle : strings.accountsNew
  const money = (value: string | number) => formatMoney(String(value), currency, language)
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{title}</h2>
      <NameField label={strings.accountNameLabel} value={input.name} placeholder={strings.accountKind(input.kind)} maxLength={MAX_NAME_LENGTH} error={null} onChange={(name) => change({ name })} />
      {owners && <OwnerChoice owners={owners} value={input.ownerId} onChange={(ownerId) => change({ ownerId })} />}
      <span className={FIELD_LABEL}>{strings.accountBankLabel}</span>
      <div className="-mx-gutter -my-1.5 flex gap-2 overflow-x-auto px-gutter py-1.5 [scrollbar-width:none]">
        {presets.map((preset) => (
          <BankChoice key={preset.bank} preset={preset} count={banks.find((bank) => bank.name === preset.bank)?.accounts.length ?? 0} selected={!customBank && input.bank === preset.bank} onPick={() => pickBank(preset)} />
        ))}
        <button type="button" className={cn(BANK_ADD, customBank && 'border-accent text-accent')} onClick={() => { setCustomBank(true); change({ bank: '' }) }}>
          <span aria-hidden="true" className="flex">
            {findStackOf(currency).map((logo, index) => <img key={logo} src={logo} alt="" className={cn('size-[22px] rounded-[7px] shadow-[0_0_0_2px_var(--bg)]', index > 0 && '-ml-2')} />)}
          </span>
          {strings.accountNewBank}
        </button>
      </div>
      {customBank && (
        <BankSearch query={input.bank} currency={currency} maxLength={MAX_NAME_LENGTH} onQuery={(bank) => change({ bank })} onPick={pickCatalogBank} />
      )}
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
      {account && <AccountLimitRows account={account} month={formatCurrentMonth(language)} money={money} disabled={submit.pending} onEdit={() => setAmountField('monthlyLimit')} onRemove={() => void saveLimit(null)} />}
      {credit && <AmountRow label={strings.accountLimitLabel} value={input.creditLimit ? money(input.creditLimit) : '—'} onClick={() => setAmountField('limit')} />}
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <Button disabled={!valid || submit.pending} onClick={save}>{submit.pending ? strings.saving : account ? strings.save : strings.accountAdd}</Button>
      {confirmingDelete && <p className={CAPTION} role="status">{strings.accountDeleteHint}</p>}
      {account && <Button variant="secondary" className={confirmingDelete ? 'text-negative' : undefined} disabled={submit.pending} onClick={remove}>{strings.accountDelete}</Button>}
    </Sheet>
  )
}

