import { useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { Category, CategoryType, Group, Me } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { EmptyCard } from '../ui/EmptyCard'
import { ChevronRightIcon, GridIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Segmented } from '../ui/Segmented'
import { SkeletonRows } from '../ui/Skeleton'
import type { ToastChange } from '../ui/Toast'
import type { Notify } from '../ui/useToast'
import { CategoryForm } from './CategoryForm'
import { RememberedPlaces } from './RememberedPlaces'
import { CATEGORY_TYPES } from './categoryTypes'
import { useCategories } from './useCategories'
import { reorderCategories } from './categoriesApi'
import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { liftFeedback, useHandleSensors } from '../ui/dnd'
import { selectionTick } from '../telegram/haptics'
import { serverMessage } from '../api/client'
import { useBudgets } from '../budgets/useBudgets'
import { cn } from '../ui/cn'
import { ICON_CIRCLE, ROWS, ROW_BUTTON, ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'
import { CategoryBudget, SortableCategory } from './SortableCategory'

const SORTABLE_ROW = cn(ROW_BUTTON, 'min-w-0 flex-1 in-data-dragging:shadow-glass in-data-dragging:[transform:scale(1.02)]')

const SKELETON_ROWS = 5

type Mode = { kind: 'list' } | { kind: 'form'; category: Category | null }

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
  const ofType = categories.state.status === 'ready' ? categories.state.data.filter((category) => category.type === type) : []
  const toList = () => setMode({ kind: 'list' })
  const saveOrder = async (ids: string[]) => {
    const others = categories.state.status === 'ready' ? categories.state.data.filter((category) => category.type !== type).map((category) => category.id) : []
    try {
      await reorderCategories(group.id, [...ids, ...others])
      categories.reload()
    } catch (error) {
      notify({ tone: 'error', title: serverMessage(error) ?? strings.saveFailed })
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

  const changed = (title: string, change: ToastChange, category: Category) => {
    categories.reload()
    budgets.reload()
    toList()
    notify({ title, subject: { emoji: category.icon, label: category.name, change } })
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
          changed(created ? strings.categoryCreatedToast : strings.categorySavedToast, created ? 'saved' : 'changed', category)
        }}
        onDeleted={(category) => changed(strings.categoryDeletedToast, 'deleted', category)}
      />
    )
  }

  return (
    <>
      <ScreenHeader title={strings.categoriesTitle} onBack={onBack} />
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
        <Button {...tourTarget('categories-add')} onClick={() => setMode({ kind: 'form', category: null })}>{strings.addCategory}</Button>
      </BottomBar>
    </>
  )
}

