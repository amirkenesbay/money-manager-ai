import { useState } from 'react'
import { useDragControls } from 'motion/react'
import type { Account, Currency } from '../api/types'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { ContextMenu, LIFT_SHADOW, type MenuItem } from '../ui/ContextMenu'
import type { AnchorRect } from '../ui/contextMenuPlacement'
import { ClockIcon, PencilIcon, SwapIcon, TrashIcon } from '../ui/icons'
import { SwipeReveal, type SwipeAction } from '../ui/SwipeReveal'
import { AccountRow } from './AccountRow'
import type { AccountPanel } from './AccountScreen'
import { BANK_PILL } from './accountStyles'

const LIFTED = 'bg-(--glass-sheet)'
const IGNORE_CLICK = () => undefined

export function BankAccountRow({ account, currency, language, manageable, onOpen, onTransfer, onDelete }: {
  account: Account
  currency: Currency
  language: string
  manageable: boolean
  onOpen: (panel?: AccountPanel) => void
  onTransfer: () => void
  onDelete: () => void
}) {
  const controls = useDragControls()
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<AnchorRect | null>(null)
  const transfer: MenuItem = { label: strings.accountTransfer, icon: <SwapIcon />, onClick: onTransfer }
  const edit: MenuItem = { label: strings.accountEdit, icon: <PencilIcon />, onClick: () => onOpen('edit') }
  const remove: MenuItem = { label: strings.delete, icon: <TrashIcon />, tone: 'danger', onClick: onDelete }
  const limit: MenuItem = { label: strings.accountLimitLabel, icon: <ClockIcon />, onClick: () => onOpen('limit') }
  const actions: SwipeAction[] = manageable ? [edit, remove] : []
  const items = manageable ? [edit, transfer, limit, remove] : [transfer]
  const face = (onClick: () => void) => <AccountRow account={account} currency={currency} language={language} onClick={onClick} />
  return (
    <div className="relative">
      <SwipeReveal pill className={BANK_PILL} actions={actions} controls={controls} open={open} onOpenChange={setOpen}
        onFullSwipe={manageable ? onDelete : undefined} onLongPress={setAnchor}>
        {face(() => onOpen())}
      </SwipeReveal>
      {anchor && <ContextMenu anchor={anchor} preview={<div className={cn(BANK_PILL, LIFTED, LIFT_SHADOW)}>{face(IGNORE_CLICK)}</div>} items={items} onClose={() => setAnchor(null)} />}
    </div>
  )
}
