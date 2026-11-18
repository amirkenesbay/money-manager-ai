import type { ReactNode } from 'react'
import { ChevronRightIcon } from './icons'
import { CAPTION } from './textStyles'
import { cn } from './cn'

export function SettingsRow({ icon, label, value, danger = false, onClick }: {
  icon: ReactNode
  label: string
  value?: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button type="button" className="settings-row" data-tone={danger ? 'negative' : undefined} onClick={onClick}>
      <span className="settings-row-icon" aria-hidden="true">{icon}</span>
      <span className="row-title settings-row-label">{label}</span>
      {value && <span className={cn(CAPTION, 'settings-row-value')}>{value}</span>}
      {!danger && <ChevronRightIcon />}
    </button>
  )
}
