import type { CSSProperties, ReactNode } from 'react'
import { SNAPPY_SPRING } from '../ui/motion'
import { motion } from 'motion/react'
import { AccountIcon } from './AccountIcon'
import { type AccountShape, cardLayoutId } from './accountLook'
import { cn } from '../ui/cn'
import { AccountGlows } from './AccountGlows'
import { CARD_SURFACE, CARD_TEXT_SHADOW } from './accountStyles'
import { AMOUNT } from '../ui/textStyles'
import type { AccountLimit } from './accountLimit'
import { LimitRing } from './LimitRing'

const CARD = cn(CARD_SURFACE, 'h-[200px] w-full flex-none justify-start rounded-[26px] shadow-[inset_0_1px_0_var(--acc-card-rim),inset_0_-1px_1px_var(--acc-card-rim-soft),0_-6px_20px_rgba(0,0,0,0.12),0_14px_34px_var(--glass-shade)]')

export function AccountCard({ name, balance, tint, shape, open = false, shared = true, layer, badge, footer, limit, onClick }: {
  name: string
  balance: ReactNode
  tint: string
  shape: AccountShape
  open?: boolean
  shared?: boolean
  layer?: number
  badge?: ReactNode
  footer?: ReactNode
  limit?: AccountLimit | null
  onClick?: () => void
}) {
  const icon = <AccountIcon shape={shape} tint={tint} bank={name} onCard />
  const style = { '--t': tint, zIndex: layer } as CSSProperties
  const className = cn(CARD, onClick && 'pressable press-well', open && 'h-[168px]')
  const body = (
    <>
      <AccountGlows place="card" />
      <span className="relative flex h-[66px] items-center gap-2.5 px-[1.125rem]">
        {limit ? <LimitRing limit={limit} onCard>{icon}</LimitRing> : icon}
        <span className={cn('min-w-0 flex-1 truncate text-[1.0625rem] font-semibold', CARD_TEXT_SHADOW)}>{name}</span>
        {badge}
        <span className={cn(AMOUNT, 'text-[1.1875rem]', CARD_TEXT_SHADOW)}>{balance}</span>
      </span>
      {footer}
    </>
  )
  const motionProps = { layoutId: shared ? cardLayoutId(name) : undefined, transition: SNAPPY_SPRING, className, style }
  if (!onClick) return <motion.div {...motionProps}>{body}</motion.div>
  return <motion.button type="button" {...motionProps} onClick={onClick}>{body}</motion.button>
}
