import { useState } from 'react'
import { closestCenter, DndContext, type DragEndEvent, DragOverlay } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Currency } from '../api/types'
import { MoneyFlow } from '../ui/MoneyFlow'
import { AccountCard } from './AccountCard'
import { tightestLimit } from './accountLimit'
import { type Bank, bankCaption, bankShape, tintOf } from './accountLook'
import { OwnerAvatars } from './OwnerAvatars'
import { ownerIdsOf, type Owners } from './owners'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useDragClickGuard, useHoldSensors } from '../ui/dnd'
import { cn } from '../ui/cn'
import { CARD_KIND } from './accountStyles'

export function BankStack({ banks, owners, currency, language, onOpen, onReorder }: {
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

export function StackCard({ bank, layer, owners, currency, language, onOpen }: {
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

export function StackCardFace({ bank, owners, currency, language, onOpen }: { bank: Bank; owners: Owners | null; currency: Currency; language: string; onOpen?: () => void }) {
  return (
    <AccountCard shared={onOpen !== undefined} name={bank.name} balance={<MoneyFlow amount={bank.balance} currency={currency} language={language} memoryKey={`acc-${bank.name}`} />} tint={tintOf(bank.color)} shape={bankShape(bank.name)}
      badge={<OwnerAvatars owners={owners} ownerIds={ownerIdsOf(bank.accounts)} />}
      footer={<span className={CARD_KIND}>{bankCaption(bank)}</span>}
      limit={tightestLimit(bank.accounts)?.limit}
      onClick={onOpen} />
  )
}
