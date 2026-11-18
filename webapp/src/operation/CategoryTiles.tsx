import { useState } from 'react'
import { selectionTick } from '../telegram/haptics'
import type { Category, CategoryType } from '../api/types'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { PlusIcon } from '../ui/icons'
import { NewCategorySheet } from './NewCategorySheet'
import { cn } from '../ui/cn'
import { TILE, TILE_ICON, TILE_NAME, TILES } from './operationStyles'
import { CAPTION } from '../ui/textStyles'

export interface CategoryCreation {
  groupId: string
  type: CategoryType
  onCreated: (category: Category) => void
}

export function CategoryTiles({ categories, selectedId, onSelect, creation }: {
  categories: Category[]
  selectedId: string | null
  onSelect: (categoryId: string) => void
  creation?: CategoryCreation
}) {
  const [creating, setCreating] = useState(false)
  if (categories.length === 0 && !creation) return <p className={CAPTION}>{strings.noCategoriesOfType}</p>

  const created = (category: Category) => {
    setCreating(false)
    creation?.onCreated(category)
    onSelect(category.id)
  }

  return (
    <div className={TILES}>
      {categories.map((category) => (
        <button key={category.id} type="button" className={TILE} aria-pressed={category.id === selectedId} onClick={() => { selectionTick(); onSelect(category.id) }}>
          <GlassIcon emoji={category.icon} size="sm" className={TILE_ICON} />
          <span className={TILE_NAME}>{category.name}</span>
        </button>
      ))}
      {creation && (
        <button type="button" className={cn(TILE, 'text-accent')} aria-label={strings.addCategory} onClick={() => setCreating(true)}>
          <span className={cn(TILE_ICON, 'flex')} aria-hidden="true"><PlusIcon /></span>
          <span className={TILE_NAME}>{strings.newCategoryTile}</span>
        </button>
      )}
      {creating && creation && (
        <NewCategorySheet groupId={creation.groupId} type={creation.type} onCreated={created} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}
