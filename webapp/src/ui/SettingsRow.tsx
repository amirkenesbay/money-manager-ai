import type { ReactNode } from 'react'
import { cn } from './cn'
import { ChevronRightIcon } from './icons'
import { ROW_TITLE } from './rowStyles'
import { CAPTION } from './textStyles'

const ROW = 'group flex min-h-13 w-full items-center gap-3 border-0 bg-transparent px-0 py-2 text-left text-text data-[tone=negative]:text-negative'
const ICON = 'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-glass text-accent shadow-glass-sm backdrop-glass group-data-[tone=negative]:text-negative has-[[data-slot=glass-icon]]:size-auto has-[[data-slot=glass-icon]]:bg-transparent has-[[data-slot=glass-icon]]:shadow-none has-[[data-slot=glass-icon]]:backdrop-none'
const LABEL = cn(ROW_TITLE, 'grow')
const VALUE = cn(CAPTION, 'font-num')

export function SettingsRow({ icon, label, value, danger = false, onClick }: {
  icon: ReactNode
  label: string
  value?: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button type="button" className={ROW} data-tone={danger ? 'negative' : undefined} onClick={onClick}>
      <span className={ICON} aria-hidden="true">{icon}</span>
      <span className={LABEL}>{label}</span>
      {value && <span className={VALUE}>{value}</span>}
      {!danger && <ChevronRightIcon />}
    </button>
  )
}
