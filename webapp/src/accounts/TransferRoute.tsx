import { motion, type TargetAndTransition } from 'motion/react'
import type { Account } from '../api/types'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { LIQUID_SPRING } from '../ui/liquid'
import { SwapVerticalIcon } from '../ui/icons'
import { AMOUNT } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { shapeOf, tintOf } from './accountLook'

const HALF_TURN_DEG = 180
const CARD = 'glass pressable relative z-1 flex h-[76px] w-full items-center gap-3 rounded-[26px] border-0 px-4 text-left text-text'
const STREAM = "pointer-events-none absolute top-[76px] left-[38px] h-[34px] w-[22px] before:absolute before:inset-y-0 before:left-[9px] before:w-1 before:rounded-sm before:bg-[color-mix(in_srgb,var(--accent)_25%,transparent)] before:content-['']"
const DRIP = 'absolute top-0 left-1.5 size-2.5 animate-[acc-drip_1.1s_ease-in_infinite] rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-accent opacity-0 motion-reduce:animate-none'
const DRIP_DELAYS_S = [0, 0.37, 0.74]
const SWAP = 'glass pressable absolute top-1/2 left-1/2 z-2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-0 p-0 text-accent'
const BURST_DROPS = [{ size: 12, delay: 0 }, { size: 9, delay: 0.06 }, { size: 7, delay: 0.12 }]
const SQUEEZE: TargetAndTransition = { scaleX: [1, 0.96, 1], scaleY: [1, 1.04, 1], transition: { duration: 0.6 } }
const SWELL: TargetAndTransition = { scaleX: [1, 1.04, 0.99, 1], scaleY: [1, 0.94, 1.02, 1], transition: { duration: 0.7, delay: 0.25 } }

interface Slot {
  role: 'from' | 'to'
  account: Account | null
  after: string | null
}

function RouteCard({ slot, sending, money, onClick }: { slot: Slot; sending: boolean; money: (value: number | string) => string; onClick: () => void }) {
  const { account, role, after } = slot
  const outgoing = role === 'from'
  const roleLabel = outgoing ? strings.accountFrom : strings.accountTo
  return (
    <motion.button type="button" layout transition={LIQUID_SPRING} className={CARD} animate={sending ? (outgoing ? SQUEEZE : SWELL) : undefined} onClick={onClick}>
      {account && <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} size="lg" />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[1rem] font-semibold">{account?.name ?? roleLabel}</span>
        <span className="text-sm text-muted">{account ? roleLabel : strings.accountPick}</span>
      </span>
      {account && (
        <span className={cn(AMOUNT, 'flex flex-col text-right')}>
          <b className="text-[1rem]">{money(account.balance)}</b>
          <small className={cn('text-sm font-normal', after === null ? 'invisible' : outgoing ? 'text-negative' : 'text-accent')}>{after === null ? ' ' : strings.accountWillBe(after)}</small>
        </span>
      )}
    </motion.button>
  )
}

export function TransferRoute({ from, to, fromAfter, toAfter, swaps, streaming, sending, money, onSwap, onPickFrom, onPickTo }: {
  from: Account | null
  to: Account | null
  fromAfter: string | null
  toAfter: string | null
  swaps: number
  streaming: boolean
  sending: boolean
  money: (value: number | string) => string
  onSwap: () => void
  onPickFrom: () => void
  onPickTo: () => void
}) {
  const slots: Slot[] = [{ role: 'from', account: from, after: fromAfter }, { role: 'to', account: to, after: toAfter }]
  return (
    <div className="relative flex flex-col gap-[34px]">
      {slots.map((slot) => <RouteCard key={slot.account?.id ?? slot.role} slot={slot} sending={sending} money={money} onClick={slot.role === 'from' ? onPickFrom : onPickTo} />)}
      {streaming && !sending && (
        <span className={STREAM} aria-hidden="true">
          {DRIP_DELAYS_S.map((delay) => <i key={delay} className={DRIP} style={{ animationDelay: `${delay}s` }} />)}
        </span>
      )}
      {sending && BURST_DROPS.map((drop) => (
        <motion.i key={drop.delay} className="pointer-events-none absolute top-[4.75rem] left-11 z-3 rounded-full bg-accent" style={{ width: drop.size, height: drop.size }}
          initial={{ y: 0, scale: 1, opacity: 1 }} animate={{ y: 46, scale: 0.3, opacity: 0 }} transition={{ duration: 0.8, delay: drop.delay }} aria-hidden="true" />
      ))}
      <motion.button type="button" className={SWAP} aria-label={strings.accountSwap} animate={{ rotate: swaps * HALF_TURN_DEG }} transition={LIQUID_SPRING} onClick={onSwap}><SwapVerticalIcon /></motion.button>
    </div>
  )
}
