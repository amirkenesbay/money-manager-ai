import { cn } from '../ui/cn'
import { AMOUNT } from '../ui/textStyles'

export const TILES = 'grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2.5'

export const TILE = 'group flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-row border-0 bg-glass px-0.5 py-1.5 text-xs font-label shadow-glass-sm backdrop-glass [transition:box-shadow_var(--press),transform_0.25s_cubic-bezier(0.3,1.4,0.5,1)] active:shadow-glass-well active:[transform:scale(0.94)] aria-pressed:text-accent aria-pressed:shadow-glass-well'

export const TILE_ICON = 'text-[1.25rem] group-aria-pressed:animate-[tile-pick_0.35s_cubic-bezier(0.3,1.6,0.5,1)]'

export const TILE_NAME = 'max-w-full truncate'

export const DATE_CHIPS = 'flex gap-2.5'

export const DATE_CHIP = 'min-h-touch grow rounded-pill border-0 bg-glass px-2 text-xs font-label shadow-glass-sm backdrop-glass [transition:box-shadow_var(--press),color_var(--press)] aria-pressed:text-accent aria-pressed:shadow-glass-well'

export const DATE_CHIP_ICON = cn(DATE_CHIP, 'inline-flex w-touch grow-0 items-center justify-center p-0')

export const DETAIL_FIELDS = 'm-0 flex flex-col rounded-card px-5 py-1.5 shadow-glass-well'

export const DETAIL_FIELD = 'flex min-h-[2.875rem] items-center gap-3 border-b border-line py-2 last:border-b-0 [&>dt]:w-32 [&>dt]:shrink-0 [&>dd]:m-0 [&>dd]:min-w-0 [&>dd]:text-sm [&>dd]:font-label [&>dd]:[overflow-wrap:anywhere]'

export const ENTRY = 'flex flex-1 flex-col gap-2.5'

export const ENTRY_HEAD = 'mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5'

export const ENTRY_BALANCE = 'glass inline-flex min-h-touch items-center gap-2 rounded-pill py-0 pr-3.5 pl-1.5 text-[1.0625rem] text-text'

export const ENTRY_FIGURE = 'flex flex-col items-end'

export const ENTRY_AMOUNT_ROW = 'flex max-w-full items-baseline gap-1.5'

export const ENTRY_AMOUNT = cn(AMOUNT, 'min-w-[1ch] max-w-full border-0 bg-transparent p-0 text-right text-[calc(clamp(2.25rem,7dvh,3.5rem)*var(--fit-scale,1))] leading-[1.05] tracking-[-0.02em] text-text caret-accent placeholder:text-muted focus:outline-none')

export const ENTRY_CURRENCY = 'flex-none text-[2.25rem] font-action text-muted'

export const ENTRY_BAR = '-mx-gutter -my-2 flex items-center gap-1.5 overflow-x-auto px-gutter py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

export const BAR_AFTER_ENTRY = 'static mt-3 bg-none pt-0 backdrop-none'

export const FORM_KEYPAD = 'flex flex-1 flex-col gap-2'
