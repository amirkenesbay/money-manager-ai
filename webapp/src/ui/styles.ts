import { cn } from './cn'

export const TOTALS_LINE = 'm-0 flex flex-wrap gap-x-3.5 gap-y-1 px-1 text-sm text-muted'

export const RING_CARD = 'glass flex justify-center rounded-[1.75rem] p-5'

export const REPORT_STACK = 'flex flex-col gap-3.5'

export const GLASS_LIST = 'glass flex flex-col rounded-[1.375rem] p-1'

export const SCREEN = 'mx-auto flex min-h-(--app-height) max-w-column flex-col gap-3.5 px-gutter pt-[calc(1.25rem+var(--inset-top))] pb-gutter [@media(max-height:680px)]:gap-2.5 [@media(max-height:680px)]:pt-[calc(1rem+var(--inset-top))]'

export const WITH_TAB_BAR = 'pb-[calc(var(--gutter)+7rem)] short:pb-[calc(var(--gutter)+6rem)] shorter:pb-[calc(var(--gutter)+5rem)]'

export const MONTH_TITLE = 'text-center font-num text-lg font-heading'

export const SWIPE_FACE = 'relative touch-pan-y'

export const CARD = 'flex flex-col gap-2 rounded-card bg-glass px-gutter py-4.5 shadow-glass backdrop-glass'

export const WELL = 'flex flex-col gap-2 rounded-card px-gutter py-4.5 shadow-glass-well'

export const LINK_BUTTON = 'inline-flex min-h-touch items-center border-0 bg-transparent px-1 py-0 text-sm font-action text-accent'

export const ROUND_BUTTON = 'inline-flex size-touch shrink-0 items-center justify-center rounded-full border-0 bg-glass text-accent shadow-glass-sm backdrop-glass'

export const MONTH_ARROW = cn(ROUND_BUTTON, 'pressable press-well text-text disabled:cursor-not-allowed disabled:text-muted disabled:shadow-glass-well')

export const AVATAR = 'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-glass text-sm font-action text-accent uppercase shadow-glass-sm backdrop-glass'
