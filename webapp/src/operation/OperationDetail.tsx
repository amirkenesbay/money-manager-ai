import { useState } from 'react'
import type { Group, Operation } from '../api/types'
import { formatDayLabel, formatSignedMoney } from '../format'
import { originalText } from './foreign'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { DeleteSheet } from './DeleteSheet'
import { OPERATION_CARD } from '../ui/sharedElement'
import { ShareDetail } from '../debts/ShareDetail'
import { shareOf } from '../debts/share'
import { cn } from '../ui/cn'
import { DETAIL_FIELD, DETAIL_FIELDS } from './operationStyles'
import { CARD } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'

export function OperationDetail({ group, userId, language, operation, onBack, onEdit, onDeleted }: {
  group: Group
  userId: number
  language: string
  operation: Operation
  onBack: () => void
  onEdit: () => void
  onDeleted: (operation: Operation) => void
}) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const income = operation.type === 'INCOME'
  const share = shareOf(operation)
  const fields = [
    [strings.dateLabel, formatDayLabel(operation.operationDate, new Date(), language)],
    [strings.commentLabel, operation.description ?? strings.noComment],
    [strings.detailGroup, group.name],
    [strings.detailAuthor, operation.creatorName],
  ]
  return (
    <>
      <ScreenHeader title={strings.operationTitle} onBack={onBack} />
      <section className={cn(CARD, 'items-center')} style={{ viewTransitionName: OPERATION_CARD }}>
        <span className="flex size-16 items-center justify-center rounded-full text-[1.75rem] shadow-glass-well" aria-hidden="true">{operation.categoryIcon}</span>
        <p className={cn(AMOUNT, 'text-center text-[clamp(1.75rem,9vw,2.25rem)] tracking-[-0.02em] [overflow-wrap:anywhere]', income && 'text-accent')}>{formatSignedMoney(operation.type, operation.amount, group.currency, language)}</p>
        {operation.original && <p className={cn(CAPTION, 'm-0 font-num tabular-nums')}>{originalText(operation, language)}</p>}
        <span className={cn('rounded-[0.875rem] px-3 py-1.5 text-xs font-action shadow-glass-well', income ? 'text-accent' : 'text-negative')}>{operation.categoryName}</span>
      </section>
      <dl className={DETAIL_FIELDS}>
        {fields.map(([label, value]) => (
          <div key={label} className={DETAIL_FIELD}>
            <dt className={CAPTION}>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {share && <ShareDetail groupId={group.id} userId={userId} amount={Number(operation.amount)} share={share} currency={group.currency} language={language} />}
      <BottomBar>
        <Button variant="secondary" className="text-negative" onClick={() => setDeleteOpen(true)}>{strings.delete}</Button>
        <Button onClick={onEdit}>{strings.edit}</Button>
      </BottomBar>
      {deleteOpen && <DeleteSheet group={group} language={language} operation={operation} onDeleted={onDeleted} onClose={() => setDeleteOpen(false)} />}
    </>
  )
}
