import { cn } from './cn'

export const CHIP = 'relative inline-flex min-h-touch items-center gap-1.5 rounded-pill border border-line bg-glass px-4 text-xs font-action shadow-glass-sm backdrop-glass focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent'

export const BAR_CHIP = 'flex-none border-0 text-text whitespace-nowrap'

export const ICON_CHIP = cn(BAR_CHIP, 'w-touch justify-center p-0')

export const ICON_CHIP_ON = 'bg-glass-accent text-on-glass-accent shadow-[inset_0_1px_0_var(--glass-rim),0_4px_14px_var(--glass-accent-glow)]'
