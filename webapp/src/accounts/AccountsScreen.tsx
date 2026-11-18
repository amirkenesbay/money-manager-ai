import { useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { closestCenter, DndContext, type DragEndEvent, DragOverlay } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Account, AccountsOverview, Currency, Group } from '../api/types'
import { formatMoney } from '../format'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { MoneyFlow } from '../ui/MoneyFlow'
import { LoadError } from '../ui/LoadError'
import { CheckIcon, PlusIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { AccountCard } from './AccountCard'
import { AccountIcon } from './AccountIcon'
import { type Bank, bankCaption, bankShape, banksOf, tintOf, totalsOf } from './accountLook'
import { AccountSheet, type AccountSheetResult } from './AccountSheet'
import { reorderAccounts } from './accountsApi'
import { BankScreen } from './BankScreen'
import { type ReconcileRecord, ReconcileScreen } from './ReconcileScreen'
import { OwnerAvatars } from './OwnerAvatars'
import { type OwnerId, ownerIdsOf, ownerName, ownerOrder, type Owners, useOwners } from './owners'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useDragClickGuard, useHoldSensors } from '../ui/dnd'
import { useAccounts } from './useAccounts'
import { cn } from '../ui/cn'
import { ACCOUNTS_PAGE, CARD_KIND, SPACER } from './accountStyles'
import { AMOUNT, CAPTION, HINT, STATE_TITLE } from '../ui/textStyles'

const SPLIT = 'glass flex flex-col gap-px rounded-[0.875rem] px-2.5 py-[0.4375rem] text-[0.6875rem] text-muted'
const SPLIT_VALUE = cn(AMOUNT, 'text-md font-semibold text-text')

const SKELETON_ROWS = 3
const ALL_OWNERS = 'all'

type OwnerFilter = OwnerId | typeof ALL_OWNERS

export interface AccountsNavigation {
  onBack: () => void
  onTransfer: (fromAccountId: string | null, toAccountId?: string | null) => void
  onChanged: (toast: string) => void
  onRecord: (record: ReconcileRecord) => void
}

interface Reconciling {
  place: string | null
  accounts: Account[]
}

export function AccountsScreen({ group, userId, language, initialBank, navigation }: {
  group: Group
  userId: number
  language: string
  initialBank: string | null
  navigation: AccountsNavigation
}) {
  const accounts = useAccounts(group.id)
  const owners = useOwners(group, userId)
  const [bankName, setBankName] = useState<string | null>(initialBank)
  const [overview, setOverview] = useState<AccountsOverview | null>(null)
  const [reconciling, setReconciling] = useState<Reconciling | null>(null)
  const current = overview ?? (accounts.state.status === 'ready' ? accounts.state.data : null)
  const bank = current && bankName ? banksOf(current.accounts).find((candidate) => candidate.name === bankName) ?? null : null

  const changed = (result: AccountSheetResult) => {
    setOverview(result.overview)
    if (!result.overview) accounts.reload()
    navigation.onChanged(result.toast)
  }

  const finishReconcile = (next: AccountsOverview | null) => {
    setReconciling(null)
    if (!next) return
    setOverview(next)
    navigation.onChanged(strings.accountReconciled)
  }

  if (reconciling) {
    return (
      <ReconcileScreen group={group} title={reconciling.place ? strings.accountReconcileTitle(reconciling.place) : strings.accountReconcileAllTitle} place={reconciling.place}
        accounts={reconciling.accounts} language={language} onBack={() => setReconciling(null)} onRecord={navigation.onRecord} onFinished={finishReconcile} />
    )
  }

  return (
    <LayoutGroup>
      {bank && current
        ? <BankScreen group={group} bank={bank} banks={banksOf(current.accounts)} owners={owners} language={language} onBack={() => (initialBank ? navigation.onBack() : setBankName(null))} onTransfer={navigation.onTransfer}
            onReconcile={(list) => setReconciling({ place: list.length === 1 ? list[0].name : bank.name, accounts: list })} onChanged={changed} />
        : (
          <AccountsList
            group={group}
            owners={owners}
            language={language}
            overview={current}
            loading={accounts.state.status === 'loading' && current === null}
            error={accounts.state.status === 'error' ? { message: accounts.state.message, retry: accounts.reload } : null}
            onBack={navigation.onBack}
            onOpenBank={setBankName}
            onReconcileAll={(list) => setReconciling({ place: null, accounts: list })}
            onReordered={(next, toast) => { setOverview(next); navigation.onChanged(toast) }}
            onChanged={changed}
          />
        )}
    </LayoutGroup>
  )
}

function AccountsList({ group, owners, language, overview, loading, error, onBack, onOpenBank, onReconcileAll, onReordered, onChanged }: {
  group: Group
  owners: Owners | null
  language: string
  overview: AccountsOverview | null
  loading: boolean
  error: { message: string | null; retry: () => void } | null
  onBack: () => void
  onOpenBank: (name: string) => void
  onReconcileAll: (accounts: Account[]) => void
  onReordered: (overview: AccountsOverview, toast: string) => void
  onChanged: (result: AccountSheetResult) => void
}) {
  const [creating, setCreating] = useState(false)
  const [filter, setFilter] = useState<OwnerFilter>(ALL_OWNERS)
  const visible = (overview?.accounts ?? []).filter((account) => filter === ALL_OWNERS || account.ownerId === filter)
  const banks = banksOf(visible)
  const money = (value: number | string) => formatMoney(String(value), group.currency, language)
  const addButton = (
    <button type="button" className="glass pressable grid size-touch place-items-center rounded-full p-0 text-text" aria-label={strings.accountsNew} onClick={() => setCreating(true)}><PlusIcon /></button>
  )

  const saveOrder = async (names: string[]) => {
    if (!overview) return
    const ordered = names.flatMap((name) => overview.accounts.filter((account) => account.bank === name))
    const rest = overview.accounts.filter((account) => !names.includes(account.bank))
    const firstBefore = banksOf(overview.accounts)[0]?.name
    try {
      const next = await reorderAccounts(group.id, [...ordered, ...rest].map((account) => account.id))
      onReordered(next, names[0] !== firstBefore ? strings.accountsFirst(names[0]) : strings.accountsOrderSaved)
    } catch {
      onReordered(overview, strings.saveFailed)
    }
  }

  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={strings.accountsTitle} onBack={onBack} action={addButton} />
      {loading && <SkeletonRows count={SKELETON_ROWS} />}
      {error && <LoadError message={error.message} onRetry={error.retry} />}
      {overview && overview.accounts.length === 0 && (
        <section className="flex flex-col items-center gap-2 py-8 text-center" role="status">
          <AccountIcon shape="card" tint={tintOf('GREEN')} size="big" />
          <h2 className={STATE_TITLE}>{strings.accountsEmptyTitle}</h2>
          <p className={HINT}>{strings.accountsEmptyHint}</p>
          <Button className="mt-3 self-stretch" onClick={() => setCreating(true)}>{strings.accountsNew}</Button>
        </section>
      )}
      {overview && overview.accounts.length > 0 && (
        <>
          <AccountsSummary overview={overview} shared={owners !== null} currency={group.currency} language={language} money={money} />
          {owners && <OwnerFilterChips owners={owners} accounts={overview.accounts} value={filter} onChange={setFilter} />}
          <BankStack key={String(filter)} banks={banks} owners={owners} currency={group.currency} language={language} onOpen={onOpenBank} onReorder={(names) => void saveOrder(names)} />
          <motion.button type="button" layout className="glass pressable mt-3.5 flex min-h-[60px] items-center gap-3 rounded-[24px] px-4 text-[1rem] font-semibold text-muted [&>span]:grid [&>span]:size-9 [&>span]:place-items-center [&>span]:rounded-xl [&>span]:border-[1.5px] [&>span]:border-dashed [&>span]:border-muted" onClick={() => setCreating(true)}>
            <span aria-hidden="true"><PlusIcon /></span>{strings.accountsNew}
          </motion.button>
          <span className={SPACER} />
          <Button onClick={() => onReconcileAll(visible)}><CheckIcon />{strings.accountReconcileAll}</Button>
        </>
      )}
      {creating && overview && (
        <AccountSheet groupId={group.id} banks={banksOf(overview.accounts)} owners={owners} account={null} initialBank={null} currency={group.currency} language={language}
          onDone={(result) => { setCreating(false); onChanged(result) }} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}

function BankStack({ banks, owners, currency, language, onOpen, onReorder }: {
  banks: Bank[]
  owners: Owners | null
  currency: Currency
  language: string
  onOpen: (name: string) => void
  onReorder: (names: string[]) => void
}) {
  const sensors = useHoldSensors()
  const [dragging, setDragging] = useState<string | null>(null)
  const [order, setOrder] = useState<string[] | null>(null)
  const given = banks.map((bank) => bank.name)
  const names = order && order.length === given.length && given.every((name) => order.includes(name)) ? order : given
  const byName = new Map(banks.map((bank) => [bank.name, bank]))
  const ordered = names.flatMap((name) => byName.get(name) ?? [])
  const dropped = ({ active, over }: DragEndEvent) => {
    setDragging(null)
    if (!over || active.id === over.id) return
    const next = arrayMove(names, names.indexOf(String(active.id)), names.indexOf(String(over.id)))
    setOrder(next)
    onReorder(next)
  }
  const lifted = byName.get(dragging ?? '')
  return (
    <DndContext sensors={sensors} measuring={DND_MEASURING} collisionDetection={closestCenter}
      onDragStart={({ active }) => { liftFeedback(); setDragging(String(active.id)) }} onDragEnd={dropped} onDragCancel={() => setDragging(null)}>
      <SortableContext items={names} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col">
          {ordered.map((bank, index) => <StackCard key={bank.name} bank={bank} layer={index + 1} owners={owners} currency={currency} language={language} onOpen={() => onOpen(bank.name)} />)}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {lifted && <div className="cursor-grabbing [transform:scale(1.03)_rotate(-1.5deg)] [&>*]:shadow-[inset_0_1px_0_var(--acc-card-rim),0_28px_56px_var(--glass-shade)]"><StackCardFace bank={lifted} owners={owners} currency={currency} language={language} /></div>}
      </DragOverlay>
    </DndContext>
  )
}

function StackCard({ bank, layer, owners, currency, language, onOpen }: {
  bank: Bank
  layer: number
  owners: Owners | null
  currency: Currency
  language: string
  onOpen: () => void
}) {
  const { setNodeRef, transform, transition, isDragging, listeners } = useSortable({ id: bank.name })
  const justDragged = useDragClickGuard()
  const style = { zIndex: layer, transform: CSS.Transform.toString(transform), transition }
  return (
    <div ref={setNodeRef} className={cn('relative touch-manipulation select-none [-webkit-touch-callout:none] [&+&]:-mt-32', isDragging && 'opacity-35')} style={style} {...listeners}>
      <StackCardFace bank={bank} owners={owners} currency={currency} language={language} onOpen={() => { if (!justDragged()) onOpen() }} />
    </div>
  )
}

function StackCardFace({ bank, owners, currency, language, onOpen }: { bank: Bank; owners: Owners | null; currency: Currency; language: string; onOpen?: () => void }) {
  return (
    <AccountCard shared={onOpen !== undefined} name={bank.name} balance={<MoneyFlow amount={bank.balance} currency={currency} language={language} memoryKey={`acc-${bank.name}`} />} tint={tintOf(bank.color)} shape={bankShape(bank)}
      badge={<OwnerAvatars owners={owners} ownerIds={ownerIdsOf(bank.accounts)} />}
      footer={<span className={CARD_KIND}>{bankCaption(bank)}</span>}
      onClick={onOpen} />
  )
}

function OwnerFilterChips({ owners, accounts, value, onChange }: { owners: Owners; accounts: Account[]; value: OwnerFilter; onChange: (filter: OwnerFilter) => void }) {
  const kick = useLiquidKick(value)
  const present = new Set(accounts.map((account) => account.ownerId).filter((id): id is number => id !== null))
  const options: OwnerFilter[] = [ALL_OWNERS, ...ownerOrder(owners).filter((id): id is number => id !== null && present.has(id))]
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={strings.accountOwnerLabel}>
      {options.map((option) => (
        <button key={String(option)} type="button" role="radio" aria-checked={value === option} className={cn('pressable relative min-h-touch rounded-[22px] border-0 bg-glass px-4 text-lg font-semibold text-muted', value === option && 'bg-transparent text-text')} onClick={() => onChange(option)}>
          {value === option && <motion.span layoutId="acc-filter-pill" className={cn('absolute inset-0 rounded-[inherit] border-2 border-accent bg-glass-strong shadow-[inset_0_1px_0_var(--glass-rim),0_6px_18px_var(--glass-accent-glow)]', kick)} transition={LIQUID_SPRING} />}
          <span className="relative">{option === ALL_OWNERS ? strings.accountsFilterAll : ownerName(owners, option)}</span>
        </button>
      ))}
    </div>
  )
}

function AccountsSummary({ overview, shared, currency, language, money }: { overview: AccountsOverview; shared: boolean; currency: Currency; language: string; money: (value: number | string) => string }) {
  const totals = totalsOf(overview.accounts)
  const unassigned = Number(overview.unassigned)
  return (
    <div className="flex flex-col gap-0.5">
      <span className={CAPTION}>{shared ? strings.accountsGroupTotal : strings.accountsTotal}</span>
      <MoneyFlow amount={overview.total} currency={currency} language={language} memoryKey="acc-total" className={cn(AMOUNT, 'text-[2.125rem] tracking-[-0.02em]')} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={SPLIT}>{strings.accountsAvailable}<b className={SPLIT_VALUE}>{money(totals.available)}</b></span>
        {totals.deposits > 0 && <span className={SPLIT}>{strings.accountsDeposits}<b className={SPLIT_VALUE}>{money(totals.deposits)}</b></span>}
        {totals.debt > 0 && <span className={SPLIT}>{strings.accountsDebt}<b className={cn(SPLIT_VALUE, 'text-negative')}>{money(totals.debt)}</b></span>}
        {unassigned !== 0 && <span className={SPLIT}>{strings.accountsUnassigned}<b className={SPLIT_VALUE}>{money(unassigned)}</b></span>}
      </div>
    </div>
  )
}
