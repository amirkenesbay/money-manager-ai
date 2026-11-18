import { type CSSProperties, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, AccountColor, AccountKind, AccountsOverview, Currency } from '../api/types'
import { formatMoney } from '../format'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { CheckIcon, ChevronRightIcon, PlusIcon } from '../ui/icons'
import { NameField } from '../ui/NameField'
import { Sheet } from '../ui/Sheet'
import { useSubmit } from '../ui/useSubmit'
import { AccountIcon } from './AccountIcon'
import { ACCOUNT_KINDS, type Bank, isCashBank, kindShape, PALETTE, type PresetBank, tintOf } from './accountLook'
import { type AccountInput, createAccount, deleteAccount, updateAccount } from './accountsApi'
import { AmountScreen } from './AmountScreen'
import { OwnerAvatars } from './OwnerAvatars'
import { type OwnerId, ownerName, ownerOrder, type Owners } from './owners'
import { cn } from '../ui/cn'
import { AccountGlows } from './AccountGlows'
import { CARD_TEXT_SHADOW, RING } from './accountStyles'
import { FIELD_LABEL, TEXT_FIELD } from '../ui/fieldStyles'
import { AMOUNT, CAPTION, ERROR_TEXT, SHEET_TITLE } from '../ui/textStyles'

const BANK_SHAPE = 'relative flex h-[84px] min-w-0 flex-[1_0_84px] flex-col justify-end gap-px overflow-hidden rounded-[20px] px-3 py-2.5 text-left'
const BANK_PRESET = cn(BANK_SHAPE, 'border-0 bg-transparent bg-[linear-gradient(150deg,color-mix(in_srgb,var(--t)_70%,transparent),color-mix(in_srgb,var(--t)_38%,transparent))] text-(--acc-card-text) shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_1px_rgba(255,255,255,0.2),0_10px_24px_var(--glass-shade)] [-webkit-backdrop-filter:blur(20px)_saturate(1.6)] [backdrop-filter:blur(20px)_saturate(1.6)]')
const BANK_ADD = cn(BANK_SHAPE, 'flex-[0_0_64px] items-center justify-center gap-1 border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--muted)_60%,transparent)] bg-transparent text-xs font-semibold text-muted')

const MAX_NAME_LENGTH = 30
const DEFAULT_COLOR: AccountColor = 'GREEN'
const TICK_SPRING = { type: 'spring', stiffness: 600, damping: 22 } as const

type AmountField = 'balance' | 'limit'

export interface AccountSheetResult {
  overview: AccountsOverview | null
  toast: string
}

function presetsOf(banks: Bank[]): PresetBank[] {
  const presets: PresetBank[] = [{ bank: 'Kaspi', color: 'RED' }, { bank: 'Halyk', color: 'GREEN' }, { bank: strings.accountCash, color: 'ORANGE' }]
  const existing = banks.map((bank) => ({ bank: bank.name, color: bank.color }))
  const names = new Set(existing.map((bank) => bank.bank))
  return [...existing, ...presets.filter((preset) => !names.has(preset.bank))]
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
  const presets = presetsOf(banks)
  const [input, setInput] = useState<AccountInput>(() => startingInput(account, presets.find((preset) => preset.bank === initialBank) ?? presets[0] ?? null, owners?.userId ?? null))
  const kindKick = useLiquidKick(input.kind)
  const colorKick = useLiquidKick(input.color)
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

  const pickKind = (kind: AccountKind) => change({ kind, creditLimit: kind === 'CREDIT' ? input.creditLimit : null, initialBalance: kind === 'CREDIT' || input.kind === 'CREDIT' ? '0' : input.initialBalance })

  const setAmount = (value: string) => {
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
        <AccountIcon shape={isCashBank(input.bank) ? 'cash' : kindShape(input.kind)} tint={tintOf(input.color)} size="big" />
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
          <PlusIcon />{strings.accountNewBank}
        </button>
      </div>
      {customBank && (
        <input className={TEXT_FIELD} aria-label={strings.accountBankName} placeholder={strings.accountBankName} maxLength={MAX_NAME_LENGTH} value={input.bank} onChange={(event) => change({ bank: event.target.value })} />
      )}
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={strings.accountBankLabel}>
        {ACCOUNT_KINDS.map((kind) => (
          <button key={kind} type="button" role="radio" aria-checked={input.kind === kind} className={cn('glass pressable relative flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-[20px] text-md font-medium text-muted', input.kind === kind && 'font-semibold text-text')} onClick={() => pickKind(kind)}>
            {input.kind === kind && <motion.span layoutId="acc-kind-ring" className={cn(RING, kindKick)} transition={LIQUID_SPRING} />}
            <AccountIcon shape={kindShape(kind)} tint={tintOf(input.color)} />
            {strings.accountKind(kind)}
          </button>
        ))}
      </div>
      <span className={FIELD_LABEL}>{strings.accountColorLabel}</span>
      <div className="flex justify-between px-0.5 py-1" role="radiogroup" aria-label={strings.accountColorLabel}>
        {PALETTE.map((color, index) => (
          <button key={color} type="button" role="radio" aria-checked={input.color === color} aria-label={strings.accountColorName(index)} className="pressable relative size-touch rounded-full border-0 bg-transparent bg-[radial-gradient(circle,var(--t)_0_15px,transparent_16px)] p-0" style={{ '--t': tintOf(color) } as CSSProperties} onClick={() => change({ color })}>
            {input.color === color && <motion.span layoutId="acc-color-ring" className={cn('pointer-events-none absolute inset-[3px] rounded-full border-[2.5px] border-accent', colorKick)} transition={LIQUID_SPRING} />}
          </button>
        ))}
      </div>
      <AmountRow label={credit ? strings.accountDebtLabel : strings.accountNowLabel} value={money(credit ? debt : input.initialBalance)} onClick={() => setAmountField('balance')} />
      {credit && <AmountRow label={strings.accountLimitLabel} value={input.creditLimit ? money(input.creditLimit) : '—'} onClick={() => setAmountField('limit')} />}
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <Button disabled={!valid || submit.pending} onClick={save}>{submit.pending ? strings.saving : account ? strings.save : strings.accountAdd}</Button>
      {confirmingDelete && <p className={CAPTION} role="status">{strings.accountDeleteHint}</p>}
      {account && <Button variant="secondary" className={confirmingDelete ? 'text-negative' : undefined} disabled={submit.pending} onClick={remove}>{strings.accountDelete}</Button>}
    </Sheet>
  )
}

function BankChoice({ preset, count, selected, onPick }: { preset: PresetBank; count: number; selected: boolean; onPick: () => void }) {
  const cash = isCashBank(preset.bank)
  return (
    <button type="button" className={cn(BANK_PRESET, selected && 'shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_0_2px_var(--bg),0_0_0_4px_var(--accent),0_10px_22px_var(--glass-accent-glow)]')} aria-pressed={selected} style={{ '--t': tintOf(preset.color) } as CSSProperties} onClick={onPick}>
      <AccountGlows place="bank" />
      <AccountIcon shape={cash ? 'cash' : 'card'} tint={tintOf(preset.color)} size="mini" onCard />
      <AnimatePresence>
        {selected && (
          <motion.span key="tick" className="absolute top-2 right-2 grid size-5 place-items-center rounded-[10px] bg-white text-accent" aria-hidden="true" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={TICK_SPRING}><CheckIcon /></motion.span>
        )}
      </AnimatePresence>
      <b className={cn('relative truncate text-md font-semibold', CARD_TEXT_SHADOW)}>{preset.bank}</b>
      <small className="relative text-[0.6875rem] opacity-88">{count > 0 ? strings.accountsCount(count) : cash ? strings.accountCashNote : strings.accountKind('CARD')}</small>
    </button>
  )
}

function AmountRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" className="glass pressable flex min-h-[52px] items-center justify-between rounded-[18px] px-4 text-lg text-muted" onClick={onClick}>
      <span>{label}</span>
      <b className={cn(AMOUNT, 'flex items-center gap-1.5 text-[1.1875rem] text-text')}>{value}<ChevronRightIcon /></b>
    </button>
  )
}

function OwnerChoice({ owners, value, onChange }: { owners: Owners; value: OwnerId; onChange: (ownerId: OwnerId) => void }) {
  const kick = useLiquidKick(value)
  return (
    <>
      <span className={FIELD_LABEL}>{strings.accountOwnerLabel}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={strings.accountOwnerLabel}>
        {ownerOrder(owners).map((ownerId) => (
          <button key={String(ownerId)} type="button" role="radio" aria-checked={value === ownerId} className={cn('glass pressable relative flex min-h-touch flex-none items-center gap-2 rounded-[22px] py-0 pr-4 pl-2 text-lg font-semibold text-muted', value === ownerId && 'text-text')} onClick={() => onChange(ownerId)}>
            {value === ownerId && <motion.span layoutId="acc-owner-ring" className={cn(RING, kick)} transition={LIQUID_SPRING} />}
            <OwnerAvatars owners={owners} ownerIds={[ownerId]} />
            {ownerId === owners.userId ? strings.accountOwnerMine : ownerId === null ? strings.accountOwnerShared : ownerName(owners, ownerId)}
          </button>
        ))}
      </div>
    </>
  )
}
