import { useState } from 'react'
import { closestCenter, DndContext, type DragEndEvent, DragOverlay } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Currency } from '../api/types'
import { cn } from '../ui/cn'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useDragClickGuard, useHoldSensors } from '../ui/dnd'
import type { Bank } from './accountLook'
import { BankCard } from './BankCard'
import type { Owners } from './owners'

interface BankFace {
  owners: Owners | null
  currency: Currency
  language: string
}

function SortableBank({ bank, index, face, onOpen }: { bank: Bank; index: number; face: BankFace; onOpen: () => void }) {
  const { setNodeRef, transform, transition, isDragging, listeners } = useSortable({ id: bank.name })
  const justDragged = useDragClickGuard()
  return (
    <div ref={setNodeRef} className={cn('relative touch-manipulation select-none [-webkit-touch-callout:none]', isDragging && 'opacity-35')} style={{ transform: CSS.Transform.toString(transform), transition }} {...listeners}>
      <BankCard bank={bank} index={index} {...face} onOpen={() => { if (!justDragged()) onOpen() }} />
    </div>
  )
}

export function BankList({ banks, owners, currency, language, onOpen, onReorder }: BankFace & {
  banks: Bank[]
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
  const face = { owners, currency, language }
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
        <div className="flex flex-col gap-2.5">
          {ordered.map((bank, index) => <SortableBank key={bank.name} bank={bank} index={index} face={face} onOpen={() => onOpen(bank.name)} />)}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {lifted && <div className="cursor-grabbing [transform:scale(1.03)_rotate(-1.5deg)]"><BankCard bank={lifted} {...face} /></div>}
      </DragOverlay>
    </DndContext>
  )
}
