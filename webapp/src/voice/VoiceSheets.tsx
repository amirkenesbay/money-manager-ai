import { useId, useState } from 'react'
import type { Category } from '../api/types'
import { parseAmount } from '../operation/amount'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { type Draft } from './drafts'
import { MAX_COMMENT_LENGTH } from '../operation/limits'
import { cn } from '../ui/cn'
import { TILE, TILE_ICON, TILE_NAME, TILES } from '../operation/operationStyles'
import { FIELD_INVALID, FIELD_LABEL, FIELD_MESSAGE, TEXT_FIELD } from '../ui/fieldStyles'
import { CAPTION, SHEET_TITLE } from '../ui/textStyles'

export function CategorySheet({ draft, categories, onPick, onClose }: {
  draft: Draft
  categories: Category[]
  onPick: (category: Category) => void
  onClose: () => void
}) {
  const ofType = categories.filter((category) => category.type === draft.type)
  return (
    <Sheet label={strings.categoryLabel} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.categoryLabel}</h2>
      {ofType.length === 0
        ? <p className={CAPTION}>{strings.noCategoriesOfType}</p>
        : (
          <div className={TILES}>
            {ofType.map((category) => (
              <button key={category.id} type="button" className={TILE} aria-pressed={category.id === draft.categoryId} onClick={() => onPick(category)}>
                <GlassIcon emoji={category.icon} size="sm" className={TILE_ICON} />
                <span className={TILE_NAME}>{category.name}</span>
              </button>
            ))}
          </div>
        )}
    </Sheet>
  )
}

export function TextSheet({ field, draft, onDone, onClose }: { field: 'amount' | 'comment'; draft: Draft; onDone: (draft: Draft) => void; onClose: () => void }) {
  const amountField = field === 'amount'
  const [text, setText] = useState(amountField ? draft.amount : draft.description ?? '')
  const id = useId()
  const label = amountField ? strings.amountLabel : strings.commentLabel
  const amount = parseAmount(text)
  const invalid = amountField && amount === null

  const done = () => {
    if (amountField && amount !== null) onDone({ ...draft, amount, original: amount === draft.amount ? draft.original : null })
    if (!amountField) onDone({ ...draft, description: text.trim() || null })
  }

  return (
    <Sheet label={label} onClose={onClose}>
      <label className={FIELD_LABEL} htmlFor={id}>{label}</label>
      <input
        id={id}
        className={cn(TEXT_FIELD, invalid && text.trim() !== '' && FIELD_INVALID)}
        inputMode={amountField ? 'decimal' : 'text'}
        placeholder={amountField ? '0' : strings.commentPlaceholder}
        autoComplete="off"
        maxLength={amountField ? undefined : MAX_COMMENT_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {invalid && text.trim() !== '' && <p className={cn('text-negative', FIELD_MESSAGE)} role="alert">{strings.amountInvalid}</p>}
      <Button disabled={invalid} onClick={done}>{strings.done}</Button>
    </Sheet>
  )
}
