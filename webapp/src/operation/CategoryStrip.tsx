import type { Category } from '../api/types'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { GridIcon } from '../ui/icons'
import { GlassIcon } from '../ui/GlassIcon'
import { cn } from '../ui/cn'
import { GLASS_ICON, GLASS_ICON_SIZES } from '../ui/glassIconStyles'

const STRIP_ITEM = 'flex w-[4.25rem] flex-none flex-col items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-label text-muted aria-checked:text-text [&_[data-slot=glass-icon]]:[transition:transform_var(--press)] active:[&_[data-slot=glass-icon]]:[transform:scale(0.95)] aria-checked:[&_[data-slot=glass-icon]]:shadow-[inset_0_1px_0_var(--glass-rim),0_0_0_2px_var(--t)] motion-reduce:[&_[data-slot=glass-icon]]:transition-none motion-reduce:active:[&_[data-slot=glass-icon]]:[transform:none]'
const STRIP_NAME = 'max-w-full truncate'

export function CategoryStrip({ categories, selectedId, moreLabel, onSelect, onMore }: {
  categories: Category[]
  selectedId: string | null
  moreLabel: string
  onSelect: (categoryId: string) => void
  onMore: () => void
}) {
  return (
    <div className="-mx-gutter flex gap-2.5 overflow-x-auto px-gutter py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="radiogroup" aria-label={strings.categoryLabel}>
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          role="radio"
          aria-checked={category.id === selectedId}
          className={STRIP_ITEM}
          onClick={() => {
            selectionTick()
            onSelect(category.id)
          }}
        >
          <GlassIcon emoji={category.icon} size="round" />
          <span className={STRIP_NAME}>{category.name}</span>
        </button>
      ))}
      <button type="button" className={STRIP_ITEM} aria-label={moreLabel} onClick={onMore}>
        <span className={cn(GLASS_ICON, GLASS_ICON_SIZES.round, 'text-muted')} data-slot="glass-icon" aria-hidden="true"><GridIcon /></span>
        <span className={STRIP_NAME}>{strings.seeAll}</span>
      </button>
    </div>
  )
}
