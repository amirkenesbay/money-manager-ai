import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import type { Account, Currency } from '../api/types'
import { cn } from '../ui/cn'
import { LIQUID_SPRING } from '../ui/liquid'
import { MoneyFlow } from '../ui/MoneyFlow'
import { SNAPPY_SPRING } from '../ui/motion'
import { AMOUNT } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { type Bank, bankShape, cardLayoutId, tintOf } from './accountLook'
import { limitOf, tightestLimit } from './accountLimit'
import { BANK_SURFACE, CARD_TEXT_SHADOW } from './accountStyles'
import { LimitRing } from './LimitRing'
import { OwnerAvatars } from './OwnerAvatars'
import { ownerIdsOf, type Owners } from './owners'

const CARD = cn(BANK_SURFACE, 'relative flex w-full flex-col gap-2.5 overflow-hidden rounded-[26px] border-0 px-4 py-3.5 text-left')
const MINI = 'flex h-7 items-center gap-1.5 rounded-full bg-white/20 pr-2.5 pl-1 text-[0.8125rem] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
const MINI_RING_SIZE = 20
const MINI_DOT = 'size-2 rounded-full bg-white'
const TAP_SCALE = 0.97
const ENTER = { opacity: 0, y: 40, scale: 0.94 }
const SHOWN = { opacity: 1, y: 0, scale: 1 }
const CASCADE_S = 0.08

function MiniAccount({ account }: { account: Account }) {
  const limit = limitOf(account)
  const dot = <i className={MINI_DOT} />
  return (
    <span className={MINI}>
      {limit
        ? <LimitRing limit={limit} onCard size={MINI_RING_SIZE}>{dot}</LimitRing>
        : <span className="grid size-5 place-items-center">{dot}</span>}
      {account.name}
    </span>
  )
}

export function BankCard({ bank, index = 0, owners, currency, language, onOpen }: {
  bank: Bank
  index?: number
  owners: Owners | null
  currency: Currency
  language: string
  onOpen?: () => void
}) {
  const tightest = tightestLimit(bank.accounts)
  const icon = <AccountIcon shape={bankShape(bank.name)} tint={tintOf(bank.color)} bank={bank.name} onCard />
  const body = (
    <>
      <span className="relative flex items-center gap-2.5">
        {tightest ? <LimitRing limit={tightest.limit} onCard>{icon}</LimitRing> : icon}
        <span className={cn('min-w-0 flex-1 truncate text-[1.0625rem] font-semibold', CARD_TEXT_SHADOW)}>{bank.name}</span>
        <OwnerAvatars owners={owners} ownerIds={ownerIdsOf(bank.accounts)} />
        <MoneyFlow amount={bank.balance} currency={currency} language={language} memoryKey={`acc-${bank.name}`} className={cn(AMOUNT, 'text-[1.1875rem] font-bold', CARD_TEXT_SHADOW)} />
      </span>
      <span className="relative flex flex-wrap gap-1.5">
        {bank.accounts.map((account) => <MiniAccount key={account.id} account={account} />)}
      </span>
    </>
  )
  const style = { '--t': tintOf(bank.color) } as CSSProperties
  if (!onOpen) return <div className={CARD} style={style}>{body}</div>
  return (
    <motion.button type="button" layoutId={cardLayoutId(bank.name)} className={CARD} style={style} initial={ENTER} animate={SHOWN} whileTap={{ scale: TAP_SCALE }}
      transition={{ layout: SNAPPY_SPRING, default: { ...LIQUID_SPRING, delay: index * CASCADE_S } }} onClick={onOpen}>
      {body}
    </motion.button>
  )
}
