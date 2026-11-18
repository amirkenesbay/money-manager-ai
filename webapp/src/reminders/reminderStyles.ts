import { TEXT_FIELD } from '../ui/fieldStyles'
import { cn } from '../ui/cn'
import { ROW } from '../ui/rowStyles'

export const REMINDER_ROW = cn(ROW, 'gap-2 pr-3')

export const REMINDER_OPEN = 'flex min-h-[3.375rem] min-w-0 grow items-center gap-3 border-0 bg-transparent p-0 text-left text-inherit'

export const INTERVAL_ROW = 'grid grid-cols-[auto_5rem_minmax(0,1fr)] items-center gap-2.5'

export const INTERVAL_INPUT = cn(TEXT_FIELD, 'min-w-0 text-center')

export const SELECT_FIELD = 'flex flex-col gap-2'

export const SELECT_INPUT = cn(TEXT_FIELD, 'appearance-none')
