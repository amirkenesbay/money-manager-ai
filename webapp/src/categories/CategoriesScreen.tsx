import { type ReactNode, useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { Budget, Category, CategoryType, Currency, Group, Me } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { EmptyCard } from '../ui/EmptyCard'
import { ChevronRightIcon, GridIcon, GripIcon } from '../ui/icons'
import { LimitScreen } from '../ui/LimitScreen'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Segmented } from '../ui/Segmented'
import { SkeletonRows } from '../ui/Skeleton'
import type { Notify } from '../ui/useToast'
import { CategoryForm } from './CategoryForm'
import { RememberedPlaces } from './RememberedPlaces'
import { CATEGORY_TYPES } from './categoryTypes'
import { useCategories } from './useCategories'
import { reorderCategories } from './categoriesApi'
import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { liftFeedback, useHandleSensors } from '../ui/dnd'
import { selectionTick } from '../telegram/haptics'
import { serverMessage } from '../api/client'
import { useBudgets } from '../budgets/useBudgets'
import { budgetColor } from '../budgets/budgetTone'
import { Meter } from '../ui/Meter'
import { formatMoney } from '../format'
import { cn } from '../ui/cn'
import { CAPTION } from '../ui/textStyles'
import { COUNTER_CHIP, ICON_CIRCLE, ROWS, ROW_BUTTON, ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'

const SORTABLE_ROW = cn(ROW_BUTTON, 'min-w-0 flex-1 in-data-dragging:shadow-glass in-data-dragging:[transform:scale(1.02)]')

const REORDER_ROW = 'flex items-center gap-1'

const REORDER_HANDLE = 'flex size-touch items-center justify-center border-0 bg-transparent text-muted cursor-grab touch-none'

const SKELETON_ROWS = 5

type Mode = { kind: 'list' } | { kind: 'form'; category: Category | null } | { kind: 'limit' } | { kind: 'budgetLimit' }

export function CategoriesScreen({ me, group, notify, onBack }: {
  me: Me
  group: Group
  notify: Notify
  onBack: () => void
}) {
  const categories = useCategories(group.id)
  const budgets = useBudgets(group.id)
  const [type, setType] = useState<CategoryType>('EXPENSE')
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  const { subscription } = me
  const limit = subscription.limits.categoriesPerType
  const free = subscription.tier === 'FREE'
  const ofType = categories.state.status === 'ready' ? categories.state.data.filter((category) => category.type === type) : []
  const toList = () => setMode({ kind: 'list' })
  const saveOrder = async (ids: string[]) => {
    const others = categories.state.status === 'ready' ? categories.state.data.filter((category) => category.type !== type).map((category) => category.id) : []
    try {
      await reorderCategories(group.id, [...ids, ...others])
      categories.reload()
    } catch (error) {
      notify({ title: serverMessage(error) ?? strings.saveFailed })
      categories.reload()
    }
  }

  const sensors = useHandleSensors()
  const [order, setOrder] = useState<string[] | null>(null)
  const givenIds = ofType.map((category) => category.id)
  const orderedIds = order && order.length === givenIds.length && givenIds.every((id) => order.includes(id)) ? order : givenIds
  const dropped = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const next = arrayMove(orderedIds, orderedIds.indexOf(String(active.id)), orderedIds.indexOf(String(over.id)))
    setOrder(next)
    selectionTick()
    void saveOrder(next)
  }

  const budgetOf = (categoryId: string) => (budgets.state.status === 'ready' ? budgets.state.data.find((budget) => budget.categoryId === categoryId) : undefined)

  const changed = (title: string, category: Category) => {
    categories.reload()
    budgets.reload()
    toList()
    notify({ title, detail: `${category.icon} ${category.name}` })
  }

  if (mode.kind === 'form') {
    return (
      <CategoryForm
        group={group}
        language={me.language}
        type={type}
        category={mode.category}
        onBack={toList}
        onSaved={(category, created) => {
          setType(category.type)
          changed(created ? strings.categoryCreatedToast : strings.categorySavedToast, category)
        }}
        onDeleted={(category) => changed(strings.categoryDeletedToast, category)}
        onLimit={() => setMode({ kind: 'limit' })}
        onBudgetLimit={() => setMode({ kind: 'budgetLimit' })}
      />
    )
  }
  if (mode.kind === 'budgetLimit') {
    const budgetLimit = subscription.limits.budgets ?? 0
    return (
      <LimitScreen
        header={strings.categoriesTitle}
        title={strings.budgetLimitTitle}
        body={strings.budgetLimitBody(budgetLimit)}
        meterLabel={strings.budgetLimitMeter}
        used={budgetLimit}
        limit={budgetLimit}
        subscribeUrl={subscription.subscribeUrl}
        backLabel={strings.backToCategories}
        onBack={toList}
      />
    )
  }
  if (mode.kind === 'limit') {
    return (
      <LimitScreen
        header={strings.categoriesTitle}
        title={strings.categoryLimitTitle}
        body={strings.categoryLimitBody(limit)}
        meterLabel={strings.categoryLimitMeter(type)}
        used={ofType.length}
        limit={limit}
        subscribeUrl={subscription.subscribeUrl}
        backLabel={strings.backToCategories}
        onBack={toList}
      />
    )
  }

  const add = () => setMode(free && ofType.length >= limit ? { kind: 'limit' } : { kind: 'form', category: null })

  return (
    <>
      <ScreenHeader
        title={strings.categoriesTitle}
        onBack={onBack}
        action={free && categories.state.status === 'ready' ? <span className={COUNTER_CHIP}>{strings.limitCounter(ofType.length, limit)}</span> : undefined}
      />
      <div {...tourTarget('categories-type')}>
        <Segmented label={strings.categoryTypeTabsLabel} options={CATEGORY_TYPES} value={type} optionKey={(option) => option} optionLabel={strings.typeFilter} onChange={setType} />
      </div>
      <ScreenTour hint="CATEGORIES" />
      {categories.state.status === 'loading' && <SkeletonRows count={SKELETON_ROWS} />}
      {categories.state.status === 'error' && <LoadError message={categories.state.message} onRetry={categories.reload} />}
      {categories.state.status === 'ready' && (ofType.length === 0
        ? <EmptyCard icon={<GridIcon />} title={strings.categoriesEmptyTitle(type)} body={strings.categoriesEmptyHint(type)} />
        : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={liftFeedback} onDragEnd={dropped}>
            <SortableContext items={orderedIds} strategy={verticalListSortingStrategy}>
              <ul className={ROWS} {...tourTarget('categories-list')}>
                {orderedIds.map((id) => ofType.find((category) => category.id === id)).filter((category): category is Category => Boolean(category)).map((category) => {
                  const budget = budgetOf(category.id)
                  return (
                    <SortableCategory key={category.id} id={category.id} handleLabel={strings.moveCategory(category.name)}>
                      <button type="button" className={SORTABLE_ROW} onClick={() => setMode({ kind: 'form', category })}>
                        <span className={ICON_CIRCLE} aria-hidden="true">{category.icon}</span>
                        <span className={ROW_MAIN}>
                          <span className={ROW_TITLE}>{category.name}</span>
                          {budget && <CategoryBudget budget={budget} currency={group.currency} language={me.language} />}
                        </span>
                        <ChevronRightIcon />
                      </button>
                    </SortableCategory>
                  )
                })}
              </ul>
            </SortableContext>
          </DndContext>
        ))}
      {categories.state.status === 'ready' && (
        <RememberedPlaces groupId={group.id} type={type} categories={categories.state.data} notify={notify} />
      )}
      <BottomBar>
        <Button {...tourTarget('categories-add')} onClick={add}>{strings.addCategory}</Button>
      </BottomBar>
    </>
  )
}

function CategoryBudget({ budget, currency, language }: { budget: Budget; currency: Currency; language: string }) {
  return (
    <span className="mt-1.5 flex flex-col gap-1">
      <Meter percent={budget.percent} color={budgetColor(budget.percent)} />
      <span className={CAPTION}>{strings.budgetSpentOf(formatMoney(budget.spent, currency, language), formatMoney(budget.limit, currency, language))}</span>
    </span>
  )
}

function SortableCategory({ id, handleLabel, children }: { id: string; handleLabel: string; children: ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, transform, transition, isDragging, attributes, listeners } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  return (
    <li ref={setNodeRef} style={style} data-reorder-id={id} data-dragging={isDragging || undefined}>
      <span className={REORDER_ROW}>
        {children}
        <button type="button" ref={setActivatorNodeRef} className={REORDER_HANDLE} aria-label={handleLabel} {...attributes} {...listeners}>
          <GripIcon />
        </button>
      </span>
    </li>
  )
}
