import { useState } from 'react'
import type { Category, Group, ImportCategory, ImportPreview, ImportResult } from '../api/types'
import { useCategories } from '../categories/useCategories'
import { formatPeriod, joinMeta } from '../format'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Sheet } from '../ui/Sheet'
import { commitImport } from './importApi'
import { type Choices, choiceLabel, defaultChoices, importedCount, recognisedLabel, skippedLabel } from './importChoices'
import { cn } from '../ui/cn'
import { CARD, LINK_BUTTON } from '../ui/styles'
import { AMOUNT, CAPTION, SECTION_TITLE, SHEET_TITLE } from '../ui/textStyles'
import { ROW_TITLE } from '../ui/rowStyles'

export function ImportSummary({ group, language, importLimit, preview, onBack, onColumns, onDone, onFailed }: {
  group: Group
  language: string
  importLimit: number | null
  preview: ImportPreview
  onBack: () => void
  onColumns: () => void
  onDone: (result: ImportResult) => void
  onFailed: (error: unknown) => void
}) {
  const [choices, setChoices] = useState<Choices>(() => defaultChoices(preview))
  const [editing, setEditing] = useState<ImportCategory | null>(null)
  const [saving, setSaving] = useState(false)
  const categories = useCategories(group.id)
  const known: Category[] = categories.state.status === 'ready' ? categories.state.data : []
  const count = importedCount(preview, choices)
  const skipped = skippedLabel(preview.skipped)

  const save = async () => {
    setSaving(true)
    try {
      onDone(await commitImport(group.id, preview.token, choices))
    } catch (error) {
      setSaving(false)
      onFailed(error)
    }
  }

  return (
    <>
      <ScreenHeader title={strings.importSummary} onBack={onBack} />
      <span className="flex items-center justify-between gap-3">
        <span className={CAPTION}>{recognisedLabel(preview)}</span>
        <button type="button" className={LINK_BUTTON} onClick={onColumns}>{strings.importColumnsLink}</button>
      </span>
      <section className={cn(CARD, 'mx-0 mt-3 mb-4')}>
        <span className={cn(AMOUNT, 'text-amount-hero')}>{preview.count}</span>
        {preview.from && preview.to && <span className={CAPTION}>{joinMeta([strings.importCount(preview.count), formatPeriod(preview.from, preview.to, language)])}</span>}
        {skipped && <span className={CAPTION}>{skipped}</span>}
      </section>
      {preview.categories.length > 0 && (
        <>
          <h2 className={SECTION_TITLE}>{strings.importCategories(preview.categories.length)}</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {preview.categories.map((category) => {
              const choice = choices[category.key]
              return (
                <li key={category.key}>
                  <button type="button" className="pressable flex min-h-touch w-full items-center gap-3 border-0 border-b border-line bg-transparent px-1 py-2 text-left text-text" onClick={() => setEditing(category)}>
                    <span className={cn(ROW_TITLE, 'flex-1')}>{category.name}</span>
                    <span className={CAPTION}>{category.count}</span>
                    <span className={cn('rounded-pill border border-accent-soft px-2 py-0.5 text-xs font-action text-accent', choice?.action === 'SKIP' && 'border-line text-muted', choice?.action === 'CREATE' && 'border-warning text-warning')}>{choiceLabel(category, choice, known)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {preview.importsLeft !== null && importLimit !== null && <p className={cn(CAPTION, 'text-center')}>{strings.importLeft(preview.importsLeft, importLimit)}</p>}
      <BottomBar>
        <Button disabled={count === 0 || saving} onClick={save}>{saving ? strings.saving : count === 0 ? strings.importNothing : strings.importGo(count)}</Button>
      </BottomBar>
      {editing && (
        <Sheet label={editing.name} onClose={() => setEditing(null)}>
          <h2 className={SHEET_TITLE}>{editing.name}</h2>
          <div className="flex flex-col">
            {!editing.existingId && (
              <button type="button" role="radio" className="flex min-h-13 items-center justify-between gap-3 border-0 border-t border-line bg-transparent px-1 text-left text-lg text-text first:border-t-0 aria-checked:font-action aria-checked:text-accent aria-checked:after:content-['✓']" aria-checked={choices[editing.key]?.action === 'CREATE'} onClick={() => pick({ action: 'CREATE' })}>
                {strings.importCreate(editing.name)}
              </button>
            )}
            {known.filter((category) => category.type === editing.type).map((category) => {
              const current = choices[editing.key]
              return (
                <button key={category.id} type="button" role="radio" className="flex min-h-13 items-center justify-between gap-3 border-0 border-t border-line bg-transparent px-1 text-left text-lg text-text first:border-t-0 aria-checked:font-action aria-checked:text-accent aria-checked:after:content-['✓']" aria-checked={current?.action === 'EXISTING' && current.categoryId === category.id} onClick={() => pick({ action: 'EXISTING', categoryId: category.id })}>
                  {strings.importInto(`${category.icon} ${category.name}`)}
                </button>
              )
            })}
            <button type="button" role="radio" className="flex min-h-13 items-center justify-between gap-3 border-0 border-t border-line bg-transparent px-1 text-left text-lg text-text first:border-t-0 aria-checked:font-action aria-checked:text-accent aria-checked:after:content-['✓']" aria-checked={choices[editing.key]?.action === 'SKIP'} onClick={() => pick({ action: 'SKIP' })}>
              {strings.importDoNotMove}
            </button>
          </div>
        </Sheet>
      )}
    </>
  )

  function pick(choice: Choices[string]) {
    if (!editing) return
    setChoices((current) => ({ ...current, [editing.key]: choice }))
    setEditing(null)
  }
}
