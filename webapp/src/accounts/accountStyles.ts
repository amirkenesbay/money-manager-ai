import { AMOUNT } from '../ui/textStyles'
import { cn } from '../ui/cn'

export const ACCOUNTS_PAGE = 'flex min-h-[calc(var(--app-height)-2rem)] flex-col gap-3 pb-6'

export const SPACER = 'flex-1'

export const CARD_SURFACE = 'relative flex flex-col overflow-hidden border-0 bg-[color-mix(in_srgb,var(--t)_var(--acc-card-mix),transparent)] p-0 text-left text-(--acc-card-text) [-webkit-backdrop-filter:blur(24px)_saturate(1.4)] [backdrop-filter:blur(24px)_saturate(1.4)]'

export const CARD_TEXT_SHADOW = '[text-shadow:0_1px_2px_var(--acc-card-shadow)]'

export const CARD_KIND = 'relative block px-[1.125rem] pt-1 text-sm'

export const ROWS = 'glass flex flex-col rounded-[22px] p-1'

export const ROW = "flex min-h-[58px] w-full items-center gap-3 rounded-[18px] border-0 bg-transparent py-0 pr-3 pl-2 text-left text-text row-divider disabled:opacity-50 [&+&]:before:content-[''] in-[[data-drag-row]+[data-drag-row]]:before:content-['']"

export const ROW_MAIN = 'flex min-w-0 flex-1 flex-col gap-0.5 text-lg font-medium'

export const ROW_NAME = 'truncate'

export const ROW_NOTE = 'text-xs font-normal text-muted'

export const ROW_SUM = cn(AMOUNT, 'text-right text-lg')

export const RING = 'pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_0_0_2px_var(--accent),0_8px_22px_var(--glass-accent-glow)]'
