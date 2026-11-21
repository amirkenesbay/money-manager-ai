import { tourTarget } from '../onboarding/tourTarget'
import { strings } from '../strings'
import { tapImpact } from '../telegram/haptics'
import { cn } from '../ui/cn'
import { AI_BUBBLE_SHAPE, Orb } from '../voice/ChatParts'

const ROW = 'flex w-full items-end gap-3 border-0 bg-transparent p-0 text-left'
const BUBBLE = cn(AI_BUBBLE_SHAPE, 'flex min-h-touch min-w-0 flex-col justify-center gap-0.5 px-4 py-3')

export function AskGreeting({ onCompose }: { onCompose: () => void }) {
  return (
    <button type="button" className={cn(ROW, 'pressable')} {...tourTarget('ask')} onClick={() => { tapImpact(); onCompose() }}>
      <Orb className="size-10" />
      <span className={BUBBLE}>
        <span className="text-[1.0625rem] text-text">{strings.askBarPlaceholder}</span>
        <span className="text-xs text-muted">{strings.askBarHint}</span>
      </span>
    </button>
  )
}
