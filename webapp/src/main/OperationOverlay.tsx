import type { Group, Me, Operation } from '../api/types'
import { OperationDetail } from '../operation/OperationDetail'
import { OperationForm, type SaveResult } from '../operation/OperationForm'
import type { OperationOverlayState } from './mainTypes'

export function OperationOverlay({ overlay, group, me, onClose, onEdit, onBackToDetail, onSaved, onDeleted, onBalanceChanged, onTransfer }: {
  overlay: OperationOverlayState
  group: Group
  me: Me
  onClose: () => void
  onEdit: (operation: Operation) => void
  onBackToDetail: (operation: Operation) => void
  onSaved: (result: SaveResult) => void
  onDeleted: (operation: Operation) => void
  onBalanceChanged: (group: Group) => void
  onTransfer: (fromAccountId: string | null, amount: string) => void
}) {
  if (overlay.kind === 'detail') {
    return <OperationDetail group={group} userId={me.userId} language={me.language} operation={overlay.operation} onBack={onClose} onEdit={() => onEdit(overlay.operation)} onDeleted={onDeleted} />
  }
  const editing = overlay.operation
  return (
    <OperationForm
      key={editing?.id ?? 'new'}
      group={group}
      userId={me.userId}
      language={me.language}
      operation={editing}
      initialType={overlay.type}
      initialCategoryId={overlay.categoryId}
      initialCurrency={overlay.currency}
      initialAmount={overlay.amount}
      initialBank={overlay.bank}
      initialAccountId={overlay.accountId}
      onBack={editing ? () => onBackToDetail(editing) : onClose}
      onSaved={onSaved}
      onDeleted={onDeleted}
      onBalanceChanged={onBalanceChanged}
      onTransfer={onTransfer}
    />
  )
}
