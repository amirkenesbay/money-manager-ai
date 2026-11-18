import { AnimatePresence, motion } from 'motion/react'
import { GlassIcon } from '../ui/GlassIcon'
import type { Currency, Operation } from '../api/types'
import { formatSignedMoney } from '../format'
import { TaggedText } from './TaggedText'
import { ImpactNote } from '../debts/ImpactNote'
import { strings } from '../strings'
import { SwipeRow } from '../ui/SwipeRow'
import { OPERATION_CARD, shareElement } from '../ui/sharedElement'
import { ROW_MOTION } from '../ui/motion'
import type { OperationActions } from './operationActions'
import { originalText } from '../operation/foreign'
import { cn } from '../ui/cn'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { ROW, ROWS, ROW_MAIN, ROW_ORIGINAL, ROW_TITLE } from '../ui/rowStyles'

export function OperationList({ operations, currency, language, userId, actions, note, onSelect }: {
  operations: Operation[]
  currency: Currency
  language: string
  userId?: number
  actions?: OperationActions
  note: (operation: Operation) => string
  onSelect: (operation: Operation) => void
}) {
  return (
    <ul className={cn(ROWS, 'gap-0 rounded-[1.5rem] bg-glass px-3.5 py-1 shadow-glass backdrop-glass')}>
      <AnimatePresence initial={false}>
      {operations.map((operation) => {
        const row = (
          <button
            type="button"
            className={cn(ROW, 'pressable w-full rounded-none border-0 bg-transparent px-0 text-left shadow-none backdrop-none')}
            onClick={(event) => {
              shareElement(event.currentTarget, OPERATION_CARD)
              onSelect(operation)
            }}
          >
            <GlassIcon emoji={operation.categoryIcon} />
            <span className={ROW_MAIN}>
              <span className={ROW_TITLE}>{operation.categoryName}</span>
              <span className={CAPTION}><TaggedText text={note(operation)} /></span>
            </span>
            <span>
              <span className={cn(AMOUNT, 'text-md', operation.type === 'INCOME' && 'text-accent')}>
                {formatSignedMoney(operation.type, operation.amount, currency, language)}
              </span>
              {operation.original && <span className={ROW_ORIGINAL}>{originalText(operation, language)}</span>}
              {userId !== undefined && <ImpactNote operation={operation} userId={userId} currency={currency} language={language} />}
            </span>
          </button>
        )
        return (
          <motion.li key={operation.id} className="border-line not-first:border-t [&_:is(.to-left,.to-right)_.swipe-face]:rounded-row [&_:is(.to-left,.to-right)_.swipe-face]:bg-(--glass-sheet)" {...ROW_MOTION}>
            {actions
              ? (
                <SwipeRow
                  leftLabel={strings.delete}
                  rightLabel={strings.edit}
                  onSwipeLeft={() => actions.remove(operation)}
                  onSwipeRight={() => actions.edit(operation)}
                  onLongPress={() => actions.menu(operation)}
                >
                  {row}
                </SwipeRow>
              )
              : row}
          </motion.li>
        )
      })}
      </AnimatePresence>
    </ul>
  )
}
