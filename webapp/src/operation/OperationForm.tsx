import { type CSSProperties, useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import { serverMessage } from '../api/client'
import type { Category, CategoryType, Currency, Group, Operation, RecurrenceUnit } from '../api/types'
import { useCategories } from '../categories/useCategories'
import { formatMoney, toIsoDate } from '../format'
import { createOperation, type OperationInput, replaceOperation } from '../operations/operationsApi'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Segmented } from '../ui/Segmented'
import { useConfirmClosing } from '../ui/useConfirmClosing'
import { useShake } from '../ui/useShake'
import { HoldButton } from '../ui/HoldButton'
import { SkeletonRows } from '../ui/Skeleton'
import { PencilIcon, SwapIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { HUGE_AMOUNT } from './amount'
import { AmountPad } from './AmountPad'
import { applyPadKey, type PadKey } from './padKeys'
import { EntryHead } from './EntryHead'
import { BalanceSheet } from '../more/BalanceSheet'
import { CategoryStrip } from './CategoryStrip'
import { hasOperator } from './calc'
import { CalendarSheet } from './CalendarSheet'
import { dateChipLabel, quickDateOptions } from './dateChip'
import { CategorySheet, DateSheet, DetailsSheet } from './FormSheets'
import { DeleteSheet } from './DeleteSheet'
import { CurrencyChoices } from '../groups/CurrencyChoices'
import { rememberCurrency, rememberedRate } from './foreign'
import { RateSheet } from './RateSheet'
import { startRepeating } from '../recurring/repeatOperation'
import { tagsOf, withoutTags, withTags } from '../operations/tags'
import { ExpenseSplit } from '../debts/ExpenseSplit'
import { AccountIcon } from '../accounts/AccountIcon'
import { shapeOf, tintOf } from '../accounts/accountLook'
import { AccountPickerSheet } from '../accounts/AccountPickerSheet'
import { type Share, shareOf } from '../debts/share'
import { Chip } from '../ui/Chip'
import { BAR_CHIP, ICON_CHIP, ICON_CHIP_ON } from '../ui/chipStyles'
import { cn } from '../ui/cn'
import { BAR_AFTER_ENTRY, ENTRY, ENTRY_BAR, FORM_KEYPAD } from './operationStyles'
import { ConvertedAmount } from './ConvertedAmount'
import { accountOf } from './formStart'
import { useEntryAccount } from './useEntryAccount'
import { useEntryAmount } from './useEntryAmount'
import { EntryFigure } from './EntryFigure'
import { FIELD_MESSAGE } from '../ui/fieldStyles'
import { ERROR_TEXT, SHEET_TITLE } from '../ui/textStyles'

const OPERATION_TYPES: CategoryType[] = ['EXPENSE', 'INCOME']
const CATEGORY_SKELETON_ROWS = 2
const ENTRY_RESERVE_VAR = '--entry-reserve'
const RESERVE_WITH_ONE = '30rem'
const RESERVE_WITH_BOTH = '34rem'
type FormSheet = 'category' | 'date' | 'details' | 'currency' | 'rate' | 'balance' | 'account'

export type SaveResult = { operation: Operation; created: boolean; note?: string }

export function OperationForm({ group, userId, language, operation, initialType = 'EXPENSE', initialCategoryId, initialCurrency, initialAmount, initialBank, initialAccountId, onBack, onSaved, onDeleted, onBalanceChanged, onTransfer }: {
  group: Group
  userId: number
  language: string
  operation: Operation | null
  initialType?: CategoryType
  initialCategoryId?: string
  initialBank?: string
  initialAccountId?: string
  initialCurrency?: Currency
  initialAmount?: string
  onBack: () => void
  onSaved: (result: SaveResult) => void
  onDeleted: (operation: Operation) => void
  onBalanceChanged: (group: Group) => void
  onTransfer: (fromAccountId: string | null, amount: string) => void
}) {
  const categories = useCategories(group.id)

  return (
    <>
      <ScreenHeader title={operation ? strings.editOperationTitle : strings.newOperationTitle} onBack={onBack} />
      {categories.state.status === 'loading' && <SkeletonRows count={CATEGORY_SKELETON_ROWS} />}
      {categories.state.status === 'error' && <LoadError message={categories.state.message} onRetry={categories.reload} />}
      {categories.state.status === 'ready' && (
        <FormFields group={group} userId={userId} language={language} operation={operation} initialType={initialType} initialCategoryId={initialCategoryId} initialCurrency={initialCurrency} initialAmount={initialAmount} initialBank={initialBank} initialAccountId={initialAccountId} categories={categories.state.data} onCategoryCreated={categories.add} onSaved={onSaved} onDeleted={onDeleted} onBalanceChanged={onBalanceChanged} onTransfer={onTransfer} />
      )}
    </>
  )
}

function FormFields({ group, userId, language, operation, initialType, initialCategoryId, initialCurrency, initialAmount, initialBank, initialAccountId, categories, onCategoryCreated, onSaved, onDeleted, onBalanceChanged, onTransfer }: {
  group: Group
  userId: number
  language: string
  operation: Operation | null
  initialType: CategoryType
  initialCategoryId?: string
  initialBank?: string
  initialAccountId?: string
  initialCurrency?: Currency
  initialAmount?: string
  categories: Category[]
  onCategoryCreated: (category: Category) => void
  onSaved: (result: SaveResult) => void
  onDeleted: (operation: Operation) => void
  onBalanceChanged: (group: Group) => void
  onTransfer: (fromAccountId: string | null, amount: string) => void
}) {
  const today = toIsoDate(new Date())
  const [type, setType] = useState<CategoryType>(operation?.type ?? initialType)
  const [categoryId, setCategoryId] = useState<string | null>(operation?.categoryId ?? initialCategoryId ?? null)
  const [date, setDate] = useState(operation?.operationDate ?? today)
  const { amountText, setAmountText, currency, rateChoice, typedAmount, foreign, rateLoading, rate, amount, pickCurrency: switchCurrency, chooseRate, dropOfficialRate, resetRate } = useEntryAmount({ group, operation, initialAmount, initialCurrency, date })
  const [comment, setComment] = useState(withoutTags(operation?.description ?? null))
  const [tags, setTags] = useState(tagsOf(operation?.description ?? null))
  const [repeat, setRepeat] = useState<RecurrenceUnit | null>(null)
  const [share, setShare] = useState<Share | null>(() => (operation ? shareOf(operation) : null))
  const [sheet, setSheet] = useState<FormSheet | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [balanceVersion, setBalanceVersion] = useState(0)
  const [attempted, setAttempted] = useState(false)
  const amountShake = useShake()
  const { owners, accountList, hasAccounts, accountId, account, chooseAccount } = useEntryAccount({ group, userId, operation, initialBank, initialAccountId })

  const typeCategories = categories.filter((category) => category.type === type)
  const selectedCategory = typeCategories.find((category) => category.id === categoryId) ?? typeCategories[0] ?? null
  const calculated = hasOperator(amountText) && typedAmount !== null
  const resultText = calculated && typedAmount !== null ? formatMoney(typedAmount, currency, language) : ''
  const amountInvalid = (attempted || amountText.trim() !== '') && typedAmount === null
  const huge = amount !== null && Number(amount) >= HUGE_AMOUNT
  const quickDates = quickDateOptions()
  const splitting = group.splitExpenses && type === 'EXPENSE'
  const keypadReserve = resultText && foreign ? RESERVE_WITH_BOTH : resultText || foreign ? RESERVE_WITH_ONE : undefined
  const dirty = operation === null ? amountText.trim() !== '' || comment.trim() !== '' || tags.length > 0 : true

  useConfirmClosing(dirty)

  const selectType = (next: CategoryType) => {
    setType(next)
    setCategoryId(null)
  }

  const pickDate = (picked: string) => {
    setDate(picked)
    dropOfficialRate()
  }

  const pickCurrency = (picked: Currency) => {
    switchCurrency(picked)
    setSheet(null)
  }

  const save = async () => {
    if (typedAmount === null) {
      setAttempted(true)
      amountShake.shake()
      return
    }
    if (amount === null) {
      setSheet('rate')
      return
    }
    if (selectedCategory === null) return
    const split = splitting && share ? { payerId: share.payerId, participantIds: share.participantIds } : {}
    const original = foreign ? { original: { amount: typedAmount, currency } } : {}
    const input: OperationInput = { type, amount, categoryId: selectedCategory.id, operationDate: date, description: withTags(comment, tags), ...accountOf(hasAccounts ? accountId : operation?.accountId ?? null), ...split, ...original }
    setSaving(true)
    setSaveError(null)
    try {
      const saved = operation ? await replaceOperation(group.id, operation.id, input) : await createOperation(group.id, input)
      notifyOutcome('success')
      rememberCurrency(group.id, currency)
      const note = repeat === null ? undefined : await startRepeating(group.id, saved, { unit: repeat, interval: 1 })
      onSaved({ operation: saved, created: operation === null, note })
    } catch (error) {
      notifyOutcome('error')
      setSaveError(serverMessage(error) ?? strings.saveFailed)
      setSaving(false)
    }
  }

  const dateChip = (className: string) => (
    <Chip className={className} {...tourTarget('form-date')} aria-label={`${strings.dateLabel}: ${dateChipLabel(date, quickDates, language)}`} onClick={() => setSheet('date')}>
      {dateChipLabel(date, quickDates, language)}
    </Chip>
  )

  const pressKey = (key: PadKey) => setAmountText((current) => applyPadKey(current, key))
  const detailsCount = (comment.trim() ? 1 : 0) + tags.length + (repeat ? 1 : 0)
  const saveLabel = operation ? strings.saveChanges : strings.record

  return (
    <>
      {!operation && <ScreenTour hint="OPERATION_FORM" />}
      <div className={ENTRY} data-entry>
        <EntryHead groupId={group.id} showBalance={!operation} version={balanceVersion} type={type} amount={amount} currency={group.currency} language={language} onEditBalance={() => setSheet('balance')}>
          {hasAccounts ? dateChip('ml-auto') : <span className="ml-auto text-sm font-label text-muted">{strings.operationType(type)}</span>}
        </EntryHead>
        <EntryFigure
          amountText={amountText}
          resultText={resultText}
          currency={currency}
          income={type === 'INCOME'}
          invalid={amountInvalid}
          warning={huge}
          shake={amountShake.shakeProps}
          onChange={setAmountText}
        />
        {foreign && (
          <div className="flex flex-col items-end gap-1.5 border-t border-line pt-2">
            <ConvertedAmount amount={amount} rateMissing={rate === null && !rateLoading} currency={group.currency} language={language} onEdit={() => setSheet('rate')} />
          </div>
        )}
        {amountInvalid && <p className={cn('text-negative', FIELD_MESSAGE, 'text-right')} role="alert">{strings.amountInvalid}</p>}
        {huge && amount !== null && <p className={cn(FIELD_MESSAGE, 'text-warning text-right')} role="status">{strings.amountHuge(formatMoney(amount, group.currency, language))}</p>}

        <div {...tourTarget('form-categories')}>
          <CategoryStrip
            categories={typeCategories}
            selectedId={selectedCategory?.id ?? null}
            moreLabel={`${strings.categoryLabel}: ${selectedCategory?.name ?? ''}`}
            onSelect={setCategoryId}
            onMore={() => setSheet('category')}
          />
        </div>
        {splitting && (
          <ExpenseSplit groupId={group.id} splitDefault={group.splitDefault} userId={userId} amount={amount === null ? null : Number(amount)} currency={group.currency} language={language} share={share} onChange={setShare} />
        )}
        <div className={ENTRY_BAR}>
          <div className="flex-none" {...tourTarget('form-type')}>
            <Segmented label={strings.operationTypeLabel} options={OPERATION_TYPES} value={type} optionKey={(option) => option} optionLabel={strings.operationType} onChange={selectType} />
          </div>
          {account
            ? (
              <Chip className={cn(BAR_CHIP, 'min-w-0 max-w-[8.25rem] flex-[0_1_auto] gap-[0.3125rem] pr-2.5 pl-[0.3125rem]')} aria-label={strings.accountChip(account.name)} onClick={() => setSheet('account')}>
                <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} size="chip" />
                <span className="truncate">{account.name}</span>
              </Chip>
            )
            : !hasAccounts && dateChip(BAR_CHIP)}
          <Chip
            className={cn(ICON_CHIP, 'ml-auto', foreign && ICON_CHIP_ON)}
            aria-label={`${strings.currencyFieldLabel}: ${currency}`}
            title={strings.convertToggle}
            onClick={() => setSheet('currency')}
          >
            <SwapIcon />
          </Chip>
          <Chip
            className={cn(ICON_CHIP, detailsCount > 0 && ICON_CHIP_ON)}
            {...tourTarget('form-repeat')}
            aria-label={detailsCount > 0 ? strings.moreDetailsCount(detailsCount) : strings.moreDetails}
            onClick={() => setSheet('details')}
          >
            <PencilIcon />
          </Chip>
        </div>
        {saveError && <p className={ERROR_TEXT} role="alert">{saveError}</p>}
      </div>

      <BottomBar className={BAR_AFTER_ENTRY}>
        <div className={FORM_KEYPAD} style={{ [ENTRY_RESERVE_VAR]: keypadReserve } as CSSProperties}>
          <AmountPad onPress={pressKey} />
          {huge && !saving
            ? <HoldButton label={strings.holdToSave} disabled={selectedCategory === null} onComplete={() => void save()} />
            : (
              <Button disabled={selectedCategory === null || saving} onClick={save}>
                {saving ? strings.saving : saveLabel}
              </Button>
            )}
        </div>
      </BottomBar>

      {sheet === 'category' && (
        <CategorySheet
          group={group}
          type={type}
          categories={typeCategories}
          selected={selectedCategory}
          amount={amount}
          editing={operation}
          language={language}
          onSelect={setCategoryId}
          onCreated={onCategoryCreated}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'date' && (
        <DateSheet value={date} quickDates={quickDates} onPick={pickDate} onOpenCalendar={() => { setSheet(null); setCalendarOpen(true) }} onClose={() => setSheet(null)} />
      )}
      {sheet === 'details' && (
        <DetailsSheet
          groupId={group.id}
          comment={comment}
          tags={tags}
          repeat={repeat}
          canRepeat={operation === null}
          canDelete={operation !== null}
          onComment={setComment}
          onTags={setTags}
          onRepeat={setRepeat}
          onDelete={() => { setSheet(null); setDeleteOpen(true) }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'currency' && (
        <Sheet label={strings.currencyFieldLabel} onClose={() => setSheet(null)}>
          <h2 className={SHEET_TITLE}>{strings.currencyFieldLabel}</h2>
          <CurrencyChoices value={currency} onChange={pickCurrency} />
        </Sheet>
      )}
      {sheet === 'rate' && (
        <RateSheet
          from={currency}
          to={group.currency}
          amount={typedAmount}
          rate={rate}
          custom={rateChoice?.custom ?? false}
          remembered={rememberedRate(group.id, currency) !== null}
          language={language}
          onDone={chooseRate}
          onReset={resetRate}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'account' && (
        <AccountPickerSheet
          title={strings.accountPickTitle}
          accounts={accountList}
          owners={owners}
          selectedId={accountId}
          currency={group.currency}
          language={language}
          onPick={(picked) => { chooseAccount(picked.id); setSheet(null) }}
          onTransfer={operation ? undefined : () => onTransfer(accountId, amountText)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'balance' && (
        <BalanceSheet group={group} onSaved={(next) => { setSheet(null); setBalanceVersion((value) => value + 1); onBalanceChanged(next) }} onClose={() => setSheet(null)} />
      )}
      {calendarOpen && (
        <CalendarSheet value={date} max={today} language={language} onPick={(picked) => { pickDate(picked); setCalendarOpen(false) }} onClose={() => setCalendarOpen(false)} />
      )}
      {deleteOpen && operation && (
        <DeleteSheet group={group} language={language} operation={operation} onDeleted={onDeleted} onClose={() => setDeleteOpen(false)} />
      )}
    </>
  )
}
