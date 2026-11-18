import { cn } from './cn'

export const ROWS = 'm-0 flex list-none flex-col gap-2.5 px-0.5 py-1'

export const ROW = 'flex min-h-13.5 items-center gap-3 rounded-row bg-glass px-3.5 py-1.5 shadow-glass-sm backdrop-glass'

export const ROW_BUTTON = cn(ROW, 'pressable press-well w-full border-0 text-left')

export const ROW_MAIN = 'flex min-w-0 grow flex-col [:where(&>span)]:truncate'

export const ROW_MAIN_WRAP = cn(ROW_MAIN, '[:where(&>span)]:whitespace-normal')

export const ROW_TITLE = 'text-md font-label'

export const ROW_ORIGINAL = 'block text-right font-num text-xs text-muted tabular-nums'

export const ICON_CIRCLE = 'inline-flex size-8.5 shrink-0 items-center justify-center rounded-full text-[1rem] shadow-glass-well'

export const COUNTER_CHIP = 'inline-flex min-h-7.5 shrink-0 items-center rounded-pill px-3 font-num text-xs font-action text-muted shadow-glass-well'

export const SETTINGS_LIST = 'm-0 flex list-none flex-col rounded-[1.625rem] bg-glass px-3.5 py-1 shadow-glass backdrop-glass [&>li+li]:border-t [&>li+li]:border-line'

export const SWITCH_ROW = 'flex items-center gap-3 px-1 pt-1'
