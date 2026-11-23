import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { cn } from '../ui/cn'
import { GlassIcon } from '../ui/GlassIcon'
import { SelectionOutline } from '../ui/SelectionOutline'
import { CAPTION } from '../ui/textStyles'
import { GROUP_PURPOSES, type GroupPurpose, PURPOSE_ICONS } from './groupPurposes'

const TILE = 'glass pressable relative flex min-h-21 items-center gap-3 rounded-3xl border-0 px-3 text-left text-text'
const OUTLINE_ID = 'group-purpose'

export function GroupPurposeTiles({ value, onPick }: { value: GroupPurpose | null; onPick: (purpose: GroupPurpose) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={strings.groupPurposeLabel}>
      {GROUP_PURPOSES.map((purpose) => (
        <button key={purpose} type="button" role="radio" className={TILE} aria-checked={purpose === value} onClick={() => { selectionTick(); onPick(purpose) }}>
          {purpose === value && <SelectionOutline layoutId={OUTLINE_ID} />}
          <GlassIcon kind={PURPOSE_ICONS[purpose]} className="relative" />
          <span className="relative flex min-w-0 flex-col">
            <span className="truncate text-md font-action">{strings.groupPurposes[purpose].name}</span>
            <span className={cn(CAPTION, 'truncate')}>{strings.groupPurposes[purpose].hint}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
