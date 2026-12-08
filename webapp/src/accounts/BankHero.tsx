import type { CSSProperties } from 'react'
import type { Currency } from '../api/types'
import { cn } from '../ui/cn'
import { MoneyFlow } from '../ui/MoneyFlow'
import { AMOUNT } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { type Bank, bankCaption, bankShape, positiveShares, tintOf } from './accountLook'
import { tightestLimit } from './accountLimit'
import { BANK_SURFACE, CARD_TEXT_SHADOW, ENTER_GROW } from './accountStyles'
import { LimitRing } from './LimitRing'
import { OwnerAvatars } from './OwnerAvatars'
import { ownerIdsOf, type Owners } from './owners'
import { SplitBar } from './SplitBar'

const HERO = cn(BANK_SURFACE, 'relative flex flex-col gap-3 overflow-hidden rounded-[30px] p-[18px]', ENTER_GROW)
const SEGMENT_OPACITIES = [0.85, 0.65, 0.4, 0.3]
const WHITE = '#fff'

export function BankHero({ bank, owners, currency, language }: { bank: Bank; owners: Owners | null; currency: Currency; language: string }) {
  const tightest = tightestLimit(bank.accounts)
  const icon = <AccountIcon shape={bankShape(bank.name)} tint={tintOf(bank.color)} bank={bank.name} size="lg" onCard />
  const segments = positiveShares(bank.accounts, (account) => Number(account.balance)).map(({ item, share }, index) => ({
    key: item.id,
    share,
    color: WHITE,
    opacity: SEGMENT_OPACITIES[Math.min(index, SEGMENT_OPACITIES.length - 1)],
  }))
  return (
    <section className={HERO} style={{ '--t': tintOf(bank.color) } as CSSProperties}>
      <span className="relative flex items-center gap-3">
        {tightest ? <LimitRing limit={tightest.limit} onCard>{icon}</LimitRing> : icon}
        <span className="flex min-w-0 flex-1 flex-col">
          <b className={cn('truncate text-[1.25rem] font-bold', CARD_TEXT_SHADOW)}>{bank.name}</b>
          <span className="text-[0.875rem] opacity-85">{bankCaption(bank)}</span>
        </span>
        <OwnerAvatars owners={owners} ownerIds={ownerIdsOf(bank.accounts)} />
      </span>
      <MoneyFlow amount={bank.balance} currency={currency} language={language} className={cn(AMOUNT, 'relative text-[2.125rem] font-bold tracking-[-0.02em]', CARD_TEXT_SHADOW)} />
      {segments.length > 1 && <SplitBar segments={segments} className="h-2.5 gap-[3px]" segmentClassName="rounded-[5px]" />}
    </section>
  )
}
