import type { Group, Operation } from '../api/types'
import { formatDayLabel, formatSignedMoney, joinMeta } from '../format'
import { groupByDay } from './groupByDay'
import { OperationList } from './OperationList'
import type { OperationActions } from './operationActions'

export function OperationDays({ operations, group, language, userId, actions, showDayTotal = true, onSelect }: {
  operations: Operation[]
  group: Group
  language: string
  userId?: number
  actions?: OperationActions
  showDayTotal?: boolean
  onSelect: (operation: Operation) => void
}) {
  const today = new Date()
  const note = (operation: Operation) => {
    const parts = group.type === 'SHARED' ? [operation.creatorName, operation.description] : [operation.description]
    return joinMeta(parts)
  }
  return groupByDay(operations).map((day) => {
    const label = formatDayLabel(day.date, today, language)
    const net = formatSignedMoney(day.net < 0 ? 'EXPENSE' : 'INCOME', String(Math.abs(day.net)), group.currency, language)
    return (
      <section key={day.date} className="flex flex-col gap-1.5" aria-label={label}>
        <h2 className="m-0 flex justify-between px-1 pt-1 text-xs font-label text-muted"><span>{label}</span>{showDayTotal && <span>{net}</span>}</h2>
        <OperationList operations={day.operations} currency={group.currency} language={language} userId={userId} actions={actions} note={note} onSelect={onSelect} />
      </section>
    )
  })
}
