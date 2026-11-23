import { motion } from 'motion/react'
import type { Account, Currency } from '../api/types'
import { cn } from '../ui/cn'
import { LIQUID_SPRING } from '../ui/liquid'
import { MoneyFlow } from '../ui/MoneyFlow'
import { AMOUNT } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { limitLinesOf, limitOf } from './accountLimit'
import { GROW_ENTER, GROW_SHOWN } from './accountMotion'
import { shapeOf, tintOf } from './accountLook'
import { LIMIT_TEXT } from './accountStyles'
import { LimitRing } from './LimitRing'
import { OwnerAvatars } from './OwnerAvatars'
import type { Owners } from './owners'

const RING_SIZE = 104
const RING_STROKE = 6

export function AccountHero({ account, owners, currency, language }: { account: Account; owners: Owners | null; currency: Currency; language: string }) {
  const limit = limitOf(account)
  const icon = <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} size="hero" />
  return (
    <motion.section className="flex flex-col items-center gap-1.5 pt-2" initial={GROW_ENTER} animate={GROW_SHOWN} transition={LIQUID_SPRING}>
      {limit
        ? <LimitRing limit={limit} size={RING_SIZE} stroke={RING_STROKE}>{icon}</LimitRing>
        : <span className="grid flex-none place-items-center" style={{ width: RING_SIZE, height: RING_SIZE }}>{icon}</span>}
      <span className="mt-1.5 flex items-center gap-2 text-[1.125rem] font-semibold">{account.name}<OwnerAvatars owners={owners} ownerIds={[account.ownerId]} /></span>
      <MoneyFlow amount={account.balance} currency={currency} language={language} memoryKey={`acc-${account.id}`} className={cn(AMOUNT, 'text-[2.625rem] font-bold tracking-[-0.02em]', Number(account.balance) < 0 && 'text-negative')} />
      {limitLinesOf(account, currency, language).map((line) => (
        <span key={line.text} className={cn('text-[0.9375rem] font-semibold text-muted', LIMIT_TEXT[line.tone])}>{line.text}</span>
      ))}
    </motion.section>
  )
}
