import { useCallback } from 'react'
import type { Category, CategoryType } from '../api/types'
import { useAsync } from '../api/useAsync'
import { strings } from '../strings'
import { TrashIcon } from '../ui/icons'
import type { Notify } from '../ui/useToast'
import { fetchCategoryRules, forgetCategoryRule } from './categoriesApi'
import { ROUND_BUTTON } from '../ui/styles'
import { CAPTION, SECTION_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'

export function RememberedPlaces({ groupId, type, categories, notify }: {
  groupId: string
  type: CategoryType
  categories: Category[]
  notify: Notify
}) {
  const load = useCallback((signal: AbortSignal) => fetchCategoryRules(groupId, signal), [groupId])
  const rules = useAsync(load)
  if (rules.state.status !== 'ready') return null
  const ofType = rules.state.data.filter((rule) => categories.some((category) => category.id === rule.categoryId && category.type === type))
  if (ofType.length === 0) return null

  const forget = async (ruleId: string) => {
    try {
      await forgetCategoryRule(groupId, ruleId)
      rules.reload()
      notify({ title: strings.placeForgottenToast })
    } catch {
      notify({ title: strings.deleteFailed })
    }
  }

  return (
    <section className="mt-2 flex flex-col gap-1.5 px-1" aria-label={strings.rememberedPlacesTitle}>
      <h2 className={SECTION_TITLE}>{strings.rememberedPlacesTitle}</h2>
      <ul className="m-0 mt-1 list-none p-0">
        {ofType.map((rule) => (
          <li key={rule.id} className="flex min-h-[3.375rem] items-center gap-3 border-line py-1.5 not-first:border-t">
            <span className={ROW_MAIN}>
              <span className={ROW_TITLE}>{strings.rememberedPlace(rule.place)}</span>
              <span className={CAPTION}>{rule.categoryIcon} {rule.categoryName}</span>
            </span>
            <button type="button" className={cn(ROUND_BUTTON, 'pressable press-well text-muted')} aria-label={strings.forgetPlace(rule.place)} onClick={() => void forget(rule.id)}>
              <TrashIcon />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
