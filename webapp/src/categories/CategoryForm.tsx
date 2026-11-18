import { useState } from 'react'
import { Switch } from '../ui/Switch'
import type { Category, CategoryType, Group } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ConfirmSheet } from '../ui/ConfirmSheet'
import { EmojiPicker } from '../ui/EmojiPicker'
import { NameField } from '../ui/NameField'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Segmented } from '../ui/Segmented'
import { useConfirmClosing } from '../ui/useConfirmClosing'
import { useNameInput } from '../ui/useNameInput'
import { useSubmit } from '../ui/useSubmit'
import { createCategory, deleteCategory, setCategoryLimit, updateCategory } from './categoriesApi'
import { CATEGORY_TYPES, ICON_PRESETS, MAX_CATEGORY_NAME_LENGTH } from './categoryTypes'
import { useCategoryIcon } from './useCategoryIcon'
import { parseAmount } from '../operation/amount'
import { AmountInput } from '../ui/AmountInput'
import { LimitSlider } from '../ui/LimitSlider'
import { LINK_BUTTON } from '../ui/styles'
import { CAPTION, ERROR_TEXT, HINT } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { ROW_MAIN_WRAP, ROW_TITLE, SWITCH_ROW } from '../ui/rowStyles'

export function CategoryForm({ group, language, type, category, onBack, onSaved, onDeleted, onLimit, onBudgetLimit }: {
  group: Group
  language: string
  type: CategoryType
  category: Category | null
  onBack: () => void
  onSaved: (category: Category, created: boolean) => void
  onDeleted: (category: Category) => void
  onLimit: () => void
  onBudgetLimit: () => void
}) {
  const [formType, setFormType] = useState(category?.type ?? type)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const submit = useSubmit()
  const name = useNameInput(category?.name ?? '', submit.clearError)
  const { icon, suggestion, pick } = useCategoryIcon(category?.icon ?? null, name.value, ICON_PRESETS[formType][0])
  const [limitText, setLimitText] = useState(category?.monthlyLimit ?? '')
  const shared = group.type === 'SHARED'
  const limit = parseAmount(limitText)
  const limitInvalid = limitText.trim() !== '' && limit === null
  const [rollover, setRollover] = useState(category?.rollover ?? false)
  const limitChanged = (limit ?? null) !== (category?.monthlyLimit ?? null) || (limit !== null && rollover !== (category?.rollover ?? false))
  const dirty = name.value !== (category?.name ?? '') || (category !== null && icon !== category.icon) || limitChanged

  useConfirmClosing(dirty)

  const save = async () => {
    const trimmed = name.require()
    if (trimmed === null || limitInvalid) return
    const input = { name: trimmed, icon }
    const result = await submit.run(
      () => (category ? updateCategory(group.id, category.id, input) : createCategory(group.id, { ...input, type: formType })),
      strings.saveFailed,
    )
    if (!result.ok) {
      if (result.error.code === 'CATEGORY_LIMIT_REACHED') onLimit()
      return
    }
    if (formType !== 'EXPENSE' || !limitChanged) {
      onSaved(result.value, category === null)
      return
    }
    const limited = await submit.run(() => setCategoryLimit(group.id, result.value.id, limit, rollover), strings.saveFailed)
    if (limited.ok) onSaved(limited.value, category === null)
    else if (limited.error.code === 'BUDGET_LIMIT_REACHED') onBudgetLimit()
  }

  const nameError = name.missingError ?? (submit.error?.code === 'CATEGORY_DUPLICATE' ? submit.error.message : null)
  const otherError = submit.error && submit.error.code !== 'CATEGORY_DUPLICATE' ? submit.error.message : null

  return (
    <>
      <ScreenHeader title={category ? strings.editCategoryTitle : strings.newCategoryTitle} onBack={onBack} />
      {!category && <Segmented label={strings.operationTypeLabel} options={CATEGORY_TYPES} value={formType} optionKey={(option) => option} optionLabel={strings.operationType} onChange={setFormType} />}
      <NameField
        label={strings.nameLabel}
        value={name.value}
        placeholder={strings.categoryNamePlaceholder}
        maxLength={MAX_CATEGORY_NAME_LENGTH}
        error={nameError}
        onChange={name.change}
      />
      <EmojiPicker value={icon} presets={ICON_PRESETS[formType]} suggestion={category ? null : suggestion} onChange={pick} />
      {formType === 'EXPENSE' && (
        <>
          <AmountInput label={strings.budgetLimitLabel} value={limitText} currency={group.currency} invalid={limitInvalid} onChange={setLimitText} />
          <LimitSlider label={strings.budgetLimitLabel} value={limit === null ? null : Number(limit)} currency={group.currency} language={language} onChange={setLimitText} />
          {limit !== null && (
            <div className={SWITCH_ROW}>
              <span className={ROW_MAIN_WRAP}>
                <span className={ROW_TITLE}>{strings.budgetRolloverLabel}</span>
                <span className={CAPTION}>{strings.budgetRolloverHint}</span>
              </span>
              <Switch checked={rollover} label={strings.budgetRolloverLabel} onChange={setRollover} />
            </div>
          )}
        </>
      )}
      {category && <button type="button" className={cn(LINK_BUTTON, 'self-center text-negative')} onClick={() => setDeleteOpen(true)}>{strings.deleteCategory}</button>}
      {otherError && <p className={ERROR_TEXT} role="alert">{otherError}</p>}
      <BottomBar>
        <Button disabled={submit.pending} onClick={save}>{submit.pending ? strings.saving : category ? strings.saveChanges : strings.save}</Button>
      </BottomBar>
      {deleteOpen && category && (
        <ConfirmSheet
          title={strings.deleteCategoryQuestion(category.name)}
          confirmLabel={strings.delete}
          onConfirm={() => deleteCategory(group.id, category.id)}
          onDone={() => onDeleted(category)}
          onClose={() => setDeleteOpen(false)}
        >
          <p className={HINT}>{strings.deleteCategoryWarning}</p>
          {shared && <p className={HINT}>{strings.sharedChangeNotice}</p>}
        </ConfirmSheet>
      )}
    </>
  )
}
