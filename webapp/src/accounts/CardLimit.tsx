import { AccountIcon } from './AccountIcon'
import type { AccountShape } from './accountLook'
import { LIMIT_RING_BADGE_SIZE, LimitRing } from './LimitRing'
import type { LimitChip, LimitedAccount } from './accountLimit'
import { cn } from '../ui/cn'

const CHIP = 'absolute right-3.5 bottom-2.5 left-3.5 flex w-fit max-w-[calc(100%-1.75rem)] gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#1d2b26] group-data-drop-over/card:opacity-0'
const CHIP_OVER = 'text-[#c4262e]'

export function CardLimitRing({ limited, shape, tint, bank }: { limited: LimitedAccount; shape: AccountShape; tint: string; bank: string }) {
  return (
    <LimitRing limit={limited.limit} onCard size={LIMIT_RING_BADGE_SIZE}>
      <AccountIcon shape={shape} tint={tint} bank={bank} size="chip" onCard />
    </LimitRing>
  )
}

export function CardLimitChip({ limited, chip }: { limited: LimitedAccount; chip: LimitChip }) {
  return (
    <span className={cn(CHIP, limited.limit.tone === 'over' && CHIP_OVER)}>
      {chip.name && <span className="min-w-0 truncate">{chip.name}</span>}
      <span className="shrink-0 whitespace-nowrap">{chip.value}</span>
    </span>
  )
}
