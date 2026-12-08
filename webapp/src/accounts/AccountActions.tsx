import type { ReactNode } from 'react'
import { tapImpact } from '../telegram/haptics'
import { cn } from '../ui/cn'
import { ENTER_RISE } from './accountStyles'

const ACTION = 'flex cursor-pointer flex-col items-center gap-[7px] border-0 bg-transparent p-0 text-[0.8125rem] font-semibold text-text active:scale-88 [transition:scale_var(--appear)]'
const ACTION_ICON = 'glass grid size-[3.625rem] place-items-center rounded-full text-accent [&>svg]:size-6'
const STAGGER_S = 0.05

export interface AccountAction {
  label: string
  icon: ReactNode
  onClick: () => void
}

export function AccountActions({ actions }: { actions: AccountAction[] }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {actions.map((action, index) => (
        <button key={action.label} type="button" className={cn(ACTION, ENTER_RISE)} style={{ animationDelay: `${index * STAGGER_S}s` }} onClick={() => { tapImpact(); action.onClick() }}>
          <span className={ACTION_ICON} aria-hidden="true">{action.icon}</span>
          {action.label}
        </button>
      ))}
    </div>
  )
}
