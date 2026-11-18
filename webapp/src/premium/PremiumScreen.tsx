import type { Limits, Me, Price } from '../api/types'
import { formatDate, formatMoney } from '../format'
import { FULL_PERCENT } from '../percent'
import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { Moment } from '../three/Moment'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { CrownIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { cn } from '../ui/cn'
import { AMOUNT, CAPTION, HINT } from '../ui/textStyles'

const CROWN = 'flex size-24 items-center justify-center rounded-full bg-glass shadow-glass backdrop-glass'
const CROWN_CORE = 'flex size-[4.25rem] items-center justify-center rounded-full bg-accent text-on-accent shadow-glass-accent'
const CELL = 'px-1 py-3 text-center'
const HEAD_CELL = `${CELL} text-xs font-body text-muted`
const ROW_HEAD = cn(CELL, 'border-t border-line text-left font-action')
const VALUE_CELL = `${CELL} border-t border-line font-num text-muted`
const PREMIUM_CELL = 'font-action text-accent'

const DAYS_IN_MONTH = 30
const MONTHS_IN_YEAR = 12
const CRYSTAL_INPUT = {}

interface LimitRow {
  label: () => string
  value: (limits: Limits, language: string) => string
}

const countOrUnlimited = (count: number | null, language: string): string =>
  count === null ? strings.unlimited : new Intl.NumberFormat(language).format(count)

const LIMIT_ROWS: LimitRow[] = [
  { label: () => strings.premiumAiRow, value: (limits, language) => countOrUnlimited(limits.aiRequestsPerDay, language) },
  { label: () => strings.premiumHistoryRow, value: (limits) => (limits.historyDaysBack === null ? strings.wholeHistory : strings.historyDays(limits.historyDaysBack)) },
  { label: () => strings.premiumCategoriesRow, value: (limits, language) => countOrUnlimited(limits.categoriesPerType, language) },
  { label: () => strings.premiumGroupsRow, value: (limits, language) => countOrUnlimited(limits.ownedSharedGroups, language) },
  { label: () => strings.premiumRemindersRow, value: (limits, language) => countOrUnlimited(limits.activeNotifications, language) },
]

const monthlyOf = (prices: Price[]): Price | undefined => prices.find((price) => price.period === 'MONTH')

function yearlySaving(yearly: Price, monthly: Price | undefined): number | null {
  if (!monthly || yearly.period !== 'YEAR') return null
  const saving = Math.round((1 - Number(yearly.amount) / (Number(monthly.amount) * MONTHS_IN_YEAR)) * FULL_PERCENT)
  return saving > 0 ? saving : null
}

function PricePlans({ prices, language }: { prices: Price[]; language: string }) {
  const monthly = monthlyOf(prices)
  return (
    <ul className="m-0 grid w-full list-none grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3 p-0">
      {prices.map((price) => {
        const saving = yearlySaving(price, monthly)
        return (
          <li key={price.period} className="flex flex-col items-center gap-1 rounded-row px-2 py-3.5 shadow-glass-sm">
            <span className={CAPTION}>{strings.planPeriod[price.period]}</span>
            <span className={cn(AMOUNT, 'text-[1.875rem] tracking-[-0.02em]')}>{formatMoney(price.amount, price.currency, language)}</span>
            {price.period === 'YEAR' && <span className={CAPTION}>{strings.planPerMonth(formatMoney((Number(price.amount) / MONTHS_IN_YEAR).toFixed(2), price.currency, language))}</span>}
            {saving !== null && <span className="rounded-pill bg-(--accent-wash) px-2.5 py-0.5 text-xs font-action text-accent">{strings.planSaving(saving)}</span>}
          </li>
        )
      })}
    </ul>
  )
}

export function PremiumScreen({ me, onBack }: { me: Me; onBack: () => void }) {
  const { subscription, language } = me
  const paid = subscription.tier === 'PAID'
  const forever = paid && subscription.expiresAt === null
  const monthly = monthlyOf(subscription.prices)
  const perDay = monthly && formatMoney((Number(monthly.amount) / DAYS_IN_MONTH).toFixed(2), monthly.currency, language)

  return (
    <>
      <ScreenHeader title={strings.premiumTitle} onBack={onBack} />
      <section className="flex flex-col items-center gap-2.5">
        <Moment
          kind="crystal"
          input={CRYSTAL_INPUT}
          className="size-44"
          fallback={<span className={CROWN} aria-hidden="true"><span className={CROWN_CORE}><CrownIcon /></span></span>}
        />
        <h2 className="font-num text-[1.625rem]">{paid ? strings.premiumActiveTitle : strings.premiumTitle}</h2>
        <p className={cn(HINT, 'text-center')}>
          {forever
            ? strings.premiumForeverBody
            : paid && subscription.expiresAt ? strings.premiumActiveBody(formatDate(subscription.expiresAt, language)) : strings.premiumTagline}
        </p>
      </section>
      <table className="w-full border-separate border-spacing-0 rounded-card px-4 py-1 text-sm shadow-glass-well">
        <thead>
          <tr>
            <th scope="col" className={HEAD_CELL}><span className="sr-only">{strings.premiumTitle}</span></th>
            <th scope="col" className={HEAD_CELL}>{strings.freeColumn}</th>
            <th scope="col" className={cn(HEAD_CELL, PREMIUM_CELL)}>{strings.premiumColumn}</th>
          </tr>
        </thead>
        <tbody>
          {LIMIT_ROWS.map((row) => (
            <tr key={row.label()}>
              <th scope="row" className={ROW_HEAD}>{row.label()}</th>
              <td className={VALUE_CELL}>{row.value(subscription.freeLimits, language)}</td>
              <td className={cn(VALUE_CELL, PREMIUM_CELL)}>{row.value(subscription.paidLimits, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!paid && (
        <section className="flex flex-col items-center gap-1.5">
          <PricePlans prices={subscription.prices} language={language} />
          {perDay && <p className={CAPTION}>{strings.perDay(perDay)}</p>}
        </section>
      )}
      {!forever && (
        <>
          <p className={cn(CAPTION, 'text-center')}>{strings.tributeNote}</p>
          <BottomBar>
            <Button onClick={() => openExternalLink(subscription.subscribeUrl)}>{paid ? strings.extendPremium : strings.subscribePremium}</Button>
          </BottomBar>
        </>
      )}
    </>
  )
}
