import type { ReactNode } from 'react'
import type { Currency, Operation } from '../api/types'
import { formatDayLabel, formatSignedMoney, joinMeta } from '../format'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { CopyIcon, RefreshIcon, RepeatIcon, SwapIcon, TrashIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { cn } from '../ui/cn'
import { GLASS_LIST } from '../ui/styles'
import { CAPTION } from '../ui/textStyles'
import { ROW_TITLE } from '../ui/rowStyles'

const MENU_ACTION = "pressable flex min-h-13 items-center gap-3.5 rounded-[1.125rem] border-0 bg-transparent px-3 text-left text-md text-text row-divider [--divider-inset:3.875rem] [&+&]:before:content-['']"

export function OperationMenu({ operation, currency, language, onRepeat, onRecurring, onMoveToAccount, onCopy, onDelete, onClose }: {
  operation: Operation
  currency: Currency
  language: string
  onRepeat: () => void
  onRecurring: () => void
  onMoveToAccount?: () => void
  onCopy: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const choose = (action: () => void) => () => {
    onClose()
    action()
  }
  const amount = formatSignedMoney(operation.type, operation.amount, currency, language)
  const day = formatDayLabel(operation.operationDate, new Date(), language).toLowerCase()
  return (
    <Sheet label={strings.operationTitle} onClose={onClose}>
      <div className="flex items-center gap-3">
        <GlassIcon emoji={operation.categoryIcon} />
        <span className="flex min-w-0 flex-col">
          <span className={ROW_TITLE}>{operation.categoryName}</span>
          <span className={CAPTION}>{joinMeta([amount, day])}</span>
        </span>
      </div>
      <div className={GLASS_LIST}>
        <MenuAction icon={<RefreshIcon />} label={strings.operationRepeatToday} onClick={choose(onRepeat)} />
        <MenuAction icon={<RepeatIcon />} label={strings.operationMakeRecurring} onClick={choose(onRecurring)} />
        {onMoveToAccount && <MenuAction icon={<SwapIcon />} label={strings.moveToAccount} onClick={choose(onMoveToAccount)} />}
        <MenuAction icon={<CopyIcon />} label={strings.operationCopy} onClick={choose(onCopy)} />
        <MenuAction icon={<TrashIcon />} label={strings.deleteOperation} danger onClick={choose(onDelete)} />
      </div>
    </Sheet>
  )
}

function MenuAction({ icon, label, danger = false, onClick }: { icon: ReactNode; label: string; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={cn(MENU_ACTION, danger && 'text-negative')} onClick={onClick}>
      <span className={cn('grid size-9 place-items-center rounded-xl bg-glass', danger ? 'text-negative' : 'text-muted')} aria-hidden="true">{icon}</span>
      {label}
    </button>
  )
}
