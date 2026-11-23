import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { tapImpact } from '../telegram/haptics'
import { LIQUID_SPRING } from '../ui/liquid'
import { RISE_ENTER, RISE_SHOWN } from './accountMotion'

const ACTION = 'flex cursor-pointer flex-col items-center gap-[7px] border-0 bg-transparent p-0 text-[0.8125rem] font-semibold text-text'
const ACTION_ICON = 'glass grid size-[3.625rem] place-items-center rounded-full text-accent [&>svg]:size-6'
const TAP_SCALE = 0.88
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
        <motion.button key={action.label} type="button" className={ACTION} initial={RISE_ENTER} animate={RISE_SHOWN} whileTap={{ scale: TAP_SCALE }}
          transition={{ ...LIQUID_SPRING, delay: index * STAGGER_S }} onClick={() => { tapImpact(); action.onClick() }}>
          <span className={ACTION_ICON} aria-hidden="true">{action.icon}</span>
          {action.label}
        </motion.button>
      ))}
    </div>
  )
}
