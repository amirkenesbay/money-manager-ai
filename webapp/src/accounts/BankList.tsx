import { useState } from 'react'
import { closestCenter, DndContext, type DragEndEvent, type DragMoveEvent, type DragStartEvent, DragOverlay } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Currency } from '../api/types'
import { cn } from '../ui/cn'
import { ContextMenu, LIFT_SHADOW, type MenuItem } from '../ui/ContextMenu'
import type { AnchorRect } from '../ui/contextMenuPlacement'
import { PencilIcon, TrashIcon } from '../ui/icons'
import { strings } from '../strings'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useDragClickGuard, useHoldSensors } from '../ui/dnd'
import type { Bank } from './accountLook'
import type { AccountChange } from './accountChange'
import { BankCard } from './BankCard'
import { DeleteBankSheet, RenameBankSheet } from './BankSheets'
import type { Owners } from './owners'

const MENU_CLOSE_DRAG_PX = 12
const CARD_RADIUS = 'rounded-[26px]'

interface BankMenuState {
  bank: Bank
  anchor: AnchorRect
}

type BankSheetKind = 'rename' | 'delete'

interface BankFace {
  owners: Owners | null
  currency: Currency
  language: string
}

function SortableBank({ bank, index, face, onOpen, onHold }: { bank: Bank; index: number; face: BankFace; onOpen: () => void; onHold: (anchor: AnchorRect) => void }) {
  const { setNodeRef, node, transform, transition, isDragging, listeners } = useSortable({ id: bank.name })
  const justDragged = useDragClickGuard((activeId) => {
    const anchor = node.current?.getBoundingClientRect()
    if (activeId === bank.name && anchor) onHold(anchor)
  })
  return (
    <div ref={setNodeRef} className={cn('relative touch-manipulation select-none [-webkit-touch-callout:none]', isDragging && 'opacity-35')} style={{ transform: CSS.Transform.toString(transform), transition }} {...listeners}>
      <BankCard bank={bank} index={index} {...face} onOpen={() => { if (!justDragged()) onOpen() }} />
    </div>
  )
}

export function BankList({ groupId, banks, owners, currency, language, canManage, onOpen, onReorder, onChanged }: BankFace & {
  groupId: string
  banks: Bank[]
  canManage: (bank: Bank) => boolean
  onOpen: (name: string) => void
  onReorder: (names: string[]) => void
  onChanged: (change: AccountChange) => void
}) {
  const sensors = useHoldSensors()
  const [dragging, setDragging] = useState<string | null>(null)
  const [order, setOrder] = useState<string[] | null>(null)
  const [menu, setMenu] = useState<BankMenuState | null>(null)
  const [sheet, setSheet] = useState<{ kind: BankSheetKind; bank: Bank } | null>(null)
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
  const startDrag = ({ active }: DragStartEvent) => {
    liftFeedback()
    setDragging(String(active.id))
  }
  const moveDrag = ({ delta }: DragMoveEvent) => {
    if (menu && Math.hypot(delta.x, delta.y) > MENU_CLOSE_DRAG_PX) setMenu(null)
  }
  const menuItems = (bank: Bank): MenuItem[] => [
    { label: strings.accountEdit, icon: <PencilIcon />, onClick: () => setSheet({ kind: 'rename', bank }) },
    { label: strings.bankDelete, icon: <TrashIcon />, tone: 'danger', onClick: () => setSheet({ kind: 'delete', bank }) },
  ]
  const sheetDone = (change: AccountChange) => {
    setSheet(null)
    onChanged(change)
  }
  return (
    <DndContext sensors={sensors} measuring={DND_MEASURING} collisionDetection={closestCenter}
      onDragStart={startDrag} onDragMove={moveDrag} onDragEnd={dropped} onDragCancel={() => setDragging(null)}>
      <SortableContext items={names} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2.5">
          {ordered.map((bank, index) => <SortableBank key={bank.name} bank={bank} index={index} face={face} onOpen={() => onOpen(bank.name)} onHold={(anchor) => { if (canManage(bank)) setMenu({ bank, anchor }) }} />)}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {lifted && <div className="cursor-grabbing [transform:scale(1.03)_rotate(-1.5deg)]"><BankCard bank={lifted} {...face} /></div>}
      </DragOverlay>
      {menu && (
        <ContextMenu anchor={menu.anchor} items={menuItems(menu.bank)} onClose={() => setMenu(null)}
          preview={<div className={cn(CARD_RADIUS, LIFT_SHADOW)}><BankCard bank={menu.bank} {...face} /></div>} />
      )}
      {sheet?.kind === 'rename' && <RenameBankSheet groupId={groupId} bank={sheet.bank} onDone={sheetDone} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'delete' && <DeleteBankSheet groupId={groupId} bank={sheet.bank} onDone={sheetDone} onClose={() => setSheet(null)} />}
    </DndContext>
  )
}
