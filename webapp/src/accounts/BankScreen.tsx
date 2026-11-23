import { useState } from 'react'
import { AnimatePresence, motion, type PanInfo, useDragControls, useMotionValue, useTransform } from 'motion/react'
import type { Account, Group } from '../api/types'
import { strings } from '../strings'
import { MoneyFlow } from '../ui/MoneyFlow'
import { CheckIcon, ChevronDownIcon, PencilIcon, PlusIcon, SwapIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { AccountCard } from './AccountCard'
import { AccountRow } from './AccountRow'
import { tightestLimit } from './accountLimit'
import { BankRecent } from './BankRecent'
import { type Bank, bankCaption, bankShape, tintOf } from './accountLook'
import { AccountSheet } from './AccountSheet'
import type { AccountChange } from './accountChange'
import { FreshRow } from './FreshRow'
import { NewAccountFlow } from './newAccount/NewAccountFlow'
import { DndContext, DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useDragClickGuard, useHoldSensors } from '../ui/dnd'
import { OwnerAvatars } from './OwnerAvatars'
import { ownerIdsOf, type Owners } from './owners'
import { ROW_MOTION } from '../ui/motion'
import { SwipeReveal } from '../ui/SwipeReveal'
import { ACCOUNTS_PAGE, CARD_KIND, ROWS, SPACER } from './accountStyles'

const CLOSE_PULL_PX = 90
const PULL_FADE_PX = 160
const PULL_ELASTIC = { top: 0, bottom: 0.55 }
const FADED_ROWS = 0.3
const ROW_STAGGER_S = 0.04

type Editing = { account: Account | null } | null

export function BankScreen({ group, bank, banks, freshId, owners, language, onBack, onTransfer, onReconcile, onChanged }: {
  group: Group
  bank: Bank
  banks: Bank[]
  freshId: string | null
  owners: Owners | null
  language: string
  onBack: () => void
  onTransfer: (fromAccountId: string | null, toAccountId?: string | null) => void
  onReconcile: (accounts: Account[]) => void
  onChanged: (change: AccountChange) => void
}) {
  const [editing, setEditing] = useState<Editing>(null)
  const [dragging, setDragging] = useState<Account | null>(null)
  const sensors = useHoldSensors()
  const pull = useMotionValue(0)
  const rowsOpacity = useTransform(pull, [0, PULL_FADE_PX], [1, FADED_ROWS])
  const hintOpacity = useTransform(pull, [0, CLOSE_PULL_PX], [0, 1])
  const positive = bank.accounts.filter((account) => Number(account.balance) > 0)
  const released = (_: unknown, info: PanInfo) => {
    if (info.offset.y > CLOSE_PULL_PX) onBack()
  }
  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={bank.name} onBack={onBack} />
      <motion.span className="-mt-2 flex h-0 justify-center text-muted [transform:translateY(-0.25rem)]" style={{ opacity: hintOpacity }} aria-hidden="true"><ChevronDownIcon /></motion.span>
      <motion.div className="relative z-2 cursor-grab touch-pan-x" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={PULL_ELASTIC} dragSnapToOrigin style={{ y: pull }} onDragEnd={released}>
        <AccountCard name={bank.name} balance={<MoneyFlow amount={bank.balance} currency={group.currency} language={language} memoryKey={`acc-${bank.name}`} />} tint={tintOf(bank.color)} shape={bankShape(bank.name)} open limit={tightestLimit(bank.accounts)?.limit}
          badge={<OwnerAvatars owners={owners} ownerIds={ownerIdsOf(bank.accounts)} />}
          footer={(
            <>
              <span className={CARD_KIND}>{bankCaption(bank)}</span>
              {bank.accounts.length > 1 && (
                <span className="absolute right-[1.125rem] bottom-[1.125rem] left-[1.125rem] flex h-2.5 gap-[3px] [&>i]:rounded-[5px] [&>i]:shadow-[0_0_0_1px_rgba(255,255,255,0.35)]" aria-hidden="true">
                  {positive.map((account) => <motion.i key={account.id} layout style={{ flex: Number(account.balance), background: tintOf(account.color) }} />)}
                </span>
              )}
            </>
          )} />
      </motion.div>
      <DndContext sensors={sensors} measuring={DND_MEASURING} onDragStart={({ active }) => { liftFeedback(); setDragging(active.data.current as Account) }}
        onDragEnd={({ active, over }) => { setDragging(null); if (over && over.id !== active.id) onTransfer(String(active.id), String(over.id)) }}
        onDragCancel={() => setDragging(null)}>
      <motion.div className={ROWS} style={{ opacity: rowsOpacity }}>
        <AnimatePresence initial={false}>
        {bank.accounts.map((account, index) => (
          <DraggableRow key={account.id} account={account} index={index} fresh={account.id === freshId} group={group} language={language}
            onEdit={() => setEditing({ account })} onReconcile={() => onReconcile([account])} />
        ))}
        </AnimatePresence>
      </motion.div>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {dragging && <div className="glass cursor-grabbing rounded-[18px] [transform:scale(0.96)_rotate(-1deg)]"><AccountRow account={dragging} currency={group.currency} language={language} onClick={() => undefined} /></div>}
      </DragOverlay>
      </DndContext>
      <BankRecent group={group} bank={bank} owners={owners} language={language} />
      <span className={SPACER} />
      <div className="grid grid-cols-[1fr_1.3fr_1fr] gap-2">
        <button type="button" className="glass pressable flex h-[62px] flex-col items-center justify-center gap-1 rounded-[20px] border-0 text-sm font-semibold text-text" onClick={() => onTransfer(bank.accounts[0]?.id ?? null)}><SwapIcon />{strings.accountTransfer}</button>
        <button type="button" className="pressable flex h-[62px] flex-col items-center justify-center gap-1 rounded-[20px] border-0 text-sm font-semibold bg-glass-accent text-on-glass-accent shadow-glass-accent press-well" onClick={() => onReconcile(bank.accounts)}><CheckIcon />{strings.accountReconcile(bank.name)}</button>
        <button type="button" className="glass pressable flex h-[62px] flex-col items-center justify-center gap-1 rounded-[20px] border-0 text-sm font-semibold text-text" onClick={() => setEditing({ account: null })}><PlusIcon />{strings.accountBankLabel}</button>
      </div>
      {editing && (editing.account
        ? <AccountSheet groupId={group.id} banks={banks} owners={owners} account={editing.account} currency={group.currency} language={language}
            onDone={(change) => { setEditing(null); onChanged(change) }} onClose={() => setEditing(null)} />
        : <NewAccountFlow groupId={group.id} banks={banks} owners={owners} currency={group.currency} language={language} initialBank={bank.name}
            onDone={(change) => { setEditing(null); onChanged(change) }} onClose={() => setEditing(null)} />)}
    </div>
  )
}

function DraggableRow({ account, index, fresh, group, language, onEdit, onReconcile }: {
  account: Account
  index: number
  fresh: boolean
  group: Group
  language: string
  onEdit: () => void
  onReconcile: () => void
}) {
  const swipe = useDragControls()
  const [open, setOpen] = useState(false)
  const drag = useDraggable({ id: account.id, data: account })
  const drop = useDroppable({ id: account.id })
  const target = drop.isOver && drop.active?.id !== account.id
  const justDragged = useDragClickGuard((activeId) => { if (activeId === account.id) swipe.cancel() })
  const setRefs = (node: HTMLElement | null) => {
    drag.setNodeRef(node)
    drop.setNodeRef(node)
  }
  return (
    <motion.div
      ref={setRefs}
      data-drag-row
      className="relative touch-manipulation overflow-hidden rounded-[18px] select-none [-webkit-touch-callout:none] data-drop-over:bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] data-drop-over:outline-2 data-drop-over:outline-offset-2 data-drop-over:outline-accent"
      {...ROW_MOTION}
      transition={{ ...ROW_MOTION.transition, delay: index * ROW_STAGGER_S }}
      {...(target ? { 'data-drop-over': strings.accountDropHere } : {})}
      {...drag.listeners}
    >
      <SwipeReveal controls={swipe} open={open} onOpenChange={setOpen} actions={[
        { label: strings.accountEdit, icon: <PencilIcon />, onClick: onEdit },
        { label: strings.accountReconcileShort, icon: <CheckIcon />, tone: 'main', onClick: onReconcile },
      ]}>
        <FreshRow fresh={fresh}>
          <AccountRow account={account} currency={group.currency} language={language} onClick={() => { if (!justDragged()) onEdit() }} />
        </FreshRow>
      </SwipeReveal>
    </motion.div>
  )
}
