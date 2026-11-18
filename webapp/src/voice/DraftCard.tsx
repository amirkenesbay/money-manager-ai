import { ExpenseSplit } from '../debts/ExpenseSplit'
import { shareOf } from '../debts/share'
import type { Group, Repeat } from '../api/types'
import { CATEGORY_TYPES } from '../categories/categoryTypes'
import { formatDayLabel, formatSignedMoney } from '../format'
import { originalText } from '../operation/foreign'
import { strings } from '../strings'
import { Segmented } from '../ui/Segmented'
import { type Draft, draftReady, withType } from './drafts'
import { repeatChoiceLabel, REPEAT_CHOICES } from '../recurring/recurrence'
import { cn } from '../ui/cn'
import { DRAFT_AMOUNT, DRAFT_CARD } from './voiceStyles'
import { DETAIL_FIELD, DETAIL_FIELDS } from '../operation/operationStyles'
import { FIELD_MESSAGE } from '../ui/fieldStyles'
import { LINK_BUTTON } from '../ui/styles'
import { BADGE, CAPTION } from '../ui/textStyles'
import { ROW_ORIGINAL } from '../ui/rowStyles'

export type Field = 'amount' | 'category' | 'date' | 'comment'

export function DraftCard({ draft, group, userId, language, removable, repeated, onChange, onEdit, onRemove }: {
  draft: Draft
  group: Group
  userId: number
  language: string
  removable: boolean
  repeated: boolean
  onChange: (draft: Draft) => void
  onEdit: (field: Field) => void
  onRemove: () => void
}) {
  const income = draft.type === 'INCOME'
  const category = draft.categoryName ? `${draft.categoryIcon ?? ''} ${draft.categoryName}`.trim() : strings.pickCategory
  return (
    <section className={DRAFT_CARD}>
      <span className="flex items-center justify-between gap-3">
        <button type="button" className={cn(DRAFT_AMOUNT, income && 'text-accent')} onClick={() => onEdit('amount')}>
          {formatSignedMoney(draft.type, draft.amount, group.currency, language)}
          {draft.original && <span className={ROW_ORIGINAL}>{originalText(draft, language)}</span>}
        </button>
        {removable && <button type="button" className={cn(LINK_BUTTON, 'self-center text-negative')} onClick={onRemove}>{strings.removeOperation}</button>}
      </span>
      {repeated && <p className={cn(FIELD_MESSAGE, 'text-warning')} role="status">{strings.repeatedDraft}</p>}
      <Segmented label={strings.operationTypeLabel} options={CATEGORY_TYPES} value={draft.type} optionKey={(type) => type} optionLabel={strings.operationType} onChange={(type) => onChange(withType(draft, type))} />
      <dl className={DETAIL_FIELDS}>
        <FieldRow label={strings.categoryLabel} value={category} warning={!draftReady(draft) && draft.categoryId === null && !draft.isNewCategory} badge={draft.isNewCategory ? strings.newCategoryBadge : undefined} onClick={() => onEdit('category')} />
        <FieldRow label={strings.dateLabel} value={formatDayLabel(draft.operationDate, new Date(), language)} onClick={() => onEdit('date')} />
        <FieldRow label={strings.commentLabel} value={draft.description ?? strings.noComment} onClick={() => onEdit('comment')} />
        <FieldRow label={strings.repeatLabel} value={repeatChoiceLabel(draft.repeat?.unit ?? null)} onClick={() => onChange({ ...draft, repeat: nextRepeat(draft.repeat) })} />
      </dl>
      {group.splitExpenses && draft.type === 'EXPENSE' && (
        <ExpenseSplit
          groupId={group.id}
          splitDefault={group.splitDefault}
          userId={userId}
          amount={Number(draft.amount)}
          currency={group.currency}
          language={language}
          share={shareOf(draft)}
          onChange={(share) => onChange({ ...draft, payerId: share.payerId, participantIds: share.participantIds })}
        />
      )}
      {draft.isNewCategory && draft.categoryName && <p className={CAPTION}>{strings.newCategoryNote(draft.categoryName)}</p>}
    </section>
  )
}

export function FieldRow({ label, value, badge, warning = false, onClick }: {
  label: string
  value: string
  badge?: string
  warning?: boolean
  onClick: () => void
}) {
  return (
    <div className={DETAIL_FIELD}>
      <dt className={CAPTION}>{label}</dt>
      <dd>
        <button type="button" className={cn('inline-flex min-h-touch items-center gap-2 border-0 bg-transparent p-0 text-left font-label', warning ? 'text-warning' : 'text-inherit')} aria-label={`${label}: ${value}`} onClick={onClick}>
          {value}
          {badge && <span className={BADGE}>{badge}</span>}
        </button>
      </dd>
    </div>
  )
}

function nextRepeat(repeat: Repeat | null | undefined): Repeat | null {
  const next = REPEAT_CHOICES[(REPEAT_CHOICES.indexOf(repeat?.unit ?? null) + 1) % REPEAT_CHOICES.length]
  return next === null ? null : { unit: next, interval: 1 }
}
