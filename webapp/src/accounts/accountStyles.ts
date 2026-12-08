import type { BudgetTone } from '../budgets/budgetTone'
import { AMOUNT } from '../ui/textStyles'
import { cn } from '../ui/cn'

export const ACCOUNTS_PAGE = 'flex min-h-[calc(var(--app-height)-2rem)] flex-col gap-3 pb-6'

export const ENTER_CARD = 'animate-[acc-enter-card_var(--liquid-time)_var(--liquid-settle)_both]'

export const ENTER_GROW = 'origin-top animate-[acc-enter-grow_var(--liquid-time)_var(--liquid-settle)_both]'

export const ENTER_RISE = 'animate-[acc-enter-rise_var(--liquid-time)_var(--liquid-settle)_both]'

export const ENTER_SLIDE = 'animate-[acc-enter-slide_var(--liquid-time)_var(--liquid-settle)_both]'

export const SPACER = 'flex-1'

export const CARD_SURFACE = 'relative flex flex-col overflow-hidden border-0 bg-[color-mix(in_srgb,var(--t)_var(--acc-card-mix),transparent)] p-0 text-left text-(--acc-card-text)'

export const BANK_SURFACE = 'bg-[linear-gradient(150deg,color-mix(in_srgb,var(--t)_88%,#fff),var(--t)_55%,color-mix(in_srgb,var(--t)_68%,#000))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-1px_1px_rgba(255,255,255,0.2),0_14px_30px_var(--glass-shade)]'

export const CARD_TEXT_SHADOW = '[text-shadow:0_1px_2px_var(--acc-card-shadow)]'

export const ROWS = 'glass flex flex-col rounded-[22px] p-1'

export const BANK_ROWS = 'flex flex-col gap-2'

export const BANK_PILL = 'glass rounded-[20px]'

export const ROW = "flex min-h-[58px] w-full items-center gap-3 rounded-[18px] border-0 bg-transparent py-0 pr-3 pl-2 text-left text-text row-divider disabled:opacity-50 [&+&]:before:content-[''] in-[[data-drag-row]+[data-drag-row]]:before:content-['']"

export const ROW_MAIN = 'flex min-w-0 flex-1 flex-col gap-0.5 text-lg font-medium'

export const ROW_NAME = 'truncate'

export const ROW_NOTE = 'text-xs font-normal text-muted'

export const ROW_SUM = cn(AMOUNT, 'text-right text-lg')

export const RING = 'pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_0_0_2px_var(--accent),0_8px_22px_var(--glass-accent-glow)]'

export const BANK_SHAPE = 'relative flex h-[84px] min-w-0 flex-[1_0_84px] flex-col justify-end gap-px overflow-hidden rounded-[20px] px-3 py-2.5 text-left'

export const BANK_PRESET = cn(BANK_SHAPE, 'border-0 bg-transparent bg-[linear-gradient(150deg,color-mix(in_srgb,var(--t)_70%,transparent),color-mix(in_srgb,var(--t)_38%,transparent))] text-(--acc-card-text) shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_1px_rgba(255,255,255,0.2),0_10px_24px_var(--glass-shade)]')

export const BANK_ADD = cn(BANK_SHAPE, 'flex-[0_0_88px] items-center justify-center gap-1.5 border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--muted)_60%,transparent)] bg-transparent text-xs font-semibold text-muted')

export const AMOUNT_ROW = 'glass flex min-h-[52px] items-center justify-between rounded-[18px] px-4 text-lg text-muted'

export const LIMIT_TEXT: Record<BudgetTone, string> = { ok: '', near: 'text-warning', over: 'text-negative' }
