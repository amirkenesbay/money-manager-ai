import type { AccountsOverview, Currency } from '../api/types'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { MoneyFlow } from '../ui/MoneyFlow'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { type Bank, positiveShares, tintOf, totalsOf } from './accountLook'
import { SplitBar } from './SplitBar'

const TUBE = 'h-4 rounded-lg bg-line shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
const WAVE = 'absolute inset-0 animate-[acc-wave_3.2s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent_30%,rgba(255,255,255,0.4)_50%,transparent_70%)] motion-reduce:animate-none'
const OUTSIDE_COLOR = 'var(--muted)'
const OUTSIDE_OPACITY = 0.45
const FACT = 'glass flex flex-col gap-0.5 rounded-[20px] px-3.5 py-2.5 text-left'
const FACT_VALUE = cn(AMOUNT, 'text-[1.0625rem] font-bold')

export function AccountsHero({ overview, banks, shared, currency, language, money }: {
  overview: AccountsOverview
  banks: Bank[]
  shared: boolean
  currency: Currency
  language: string
  money: (value: number | string) => string
}) {
  const totals = totalsOf(overview.accounts)
  const unassigned = Number(overview.unassigned)
  const parts = [
    ...banks.map((bank) => ({ key: bank.name, value: bank.balance, color: tintOf(bank.color), opacity: undefined })),
    { key: strings.accountsUnassigned, value: unassigned, color: OUTSIDE_COLOR, opacity: OUTSIDE_OPACITY },
  ]
  const segments = positiveShares(parts, (part) => part.value).map(({ item, share }) => ({ key: item.key, share, color: item.color, opacity: item.opacity }))
  const facts = [
    { label: strings.accountsAvailable, value: totals.available, negative: false, shown: true },
    { label: strings.accountsDeposits, value: totals.deposits, negative: false, shown: totals.deposits > 0 },
    { label: strings.accountsDebt, value: totals.debt, negative: true, shown: totals.debt > 0 },
    { label: strings.accountsUnassigned, value: unassigned, negative: false, shown: unassigned > 0 },
  ].filter((fact) => fact.shown)
  return (
    <>
      <section className="glass flex flex-col gap-3 rounded-[30px] p-[18px]">
        <span className="text-lg text-muted">{shared ? strings.accountsGroupTotal : strings.accountsTotal}</span>
        <MoneyFlow amount={overview.total} currency={currency} language={language} memoryKey="acc-total" className={cn(AMOUNT, 'text-[2.375rem] font-bold tracking-[-0.02em]')} />
        <SplitBar segments={segments} className={TUBE}><span className={WAVE} /></SplitBar>
        <ul className="m-0 flex list-none flex-wrap gap-x-3.5 gap-y-1 p-0 text-sm text-muted">
          {segments.map((segment) => (
            <li key={segment.key} className="flex items-center gap-1.5"><i className="size-[9px] rounded-full" style={{ background: segment.color, opacity: segment.opacity }} />{segment.key}</li>
          ))}
        </ul>
      </section>
      <div className="grid grid-cols-2 gap-2.5">
        {facts.map((fact) => (
          <span key={fact.label} className={FACT}>
            <small className={CAPTION}>{fact.label}</small>
            <b className={cn(FACT_VALUE, fact.negative && 'text-negative')}>{money(fact.value)}</b>
          </span>
        ))}
      </div>
    </>
  )
}
