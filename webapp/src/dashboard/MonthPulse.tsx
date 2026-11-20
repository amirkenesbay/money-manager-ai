import type { MonthSummary } from '../api/types'
import { formatMoney, parseLocalDate } from '../format'
import { tourTarget } from '../onboarding/tourTarget'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { ChevronRightIcon } from '../ui/icons'
import { MoneyFlow } from '../ui/MoneyFlow'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { tapImpact } from '../telegram/haptics'

const RING_SIZE = 44
const RING_RADIUS = 17
const RING_STROKE = 6
const RING_LENGTH = 2 * Math.PI * RING_RADIUS
const MONTH_FORMAT: Intl.DateTimeFormatOptions = { month: 'long' }

const PULSE = 'glass pressable press-well flex min-h-16 w-full items-center gap-3 rounded-pill border-0 py-2.5 pr-4 pl-3 text-left text-text'

const spentShare = (summary: MonthSummary): number => {
  const income = Number(summary.income)
  return income > 0 ? Math.min(1, Number(summary.expense) / income) : 0
}

function caption(summary: MonthSummary, language: string): string {
  const month = parseLocalDate(summary.to).toLocaleDateString(language, MONTH_FORMAT)
  const money = (amount: string) => formatMoney(amount, summary.currency, language)
  const net = Number(summary.net)
  if (Number(summary.income) <= 0) return strings.homeForMonth(month)
  if (net < 0) return strings.monthOverspent(money(String(-net)))
  return strings.homeOfIncome(money(summary.income), month)
}

export function MonthPulse({ summary, language, onOpen }: { summary: MonthSummary; language: string; onOpen: () => void }) {
  const over = Number(summary.net) < 0 && Number(summary.income) > 0
  const share = over ? 1 : spentShare(summary)
  return (
    <button type="button" className={PULSE} onClick={() => { tapImpact(); onOpen() }} {...tourTarget('summary')}>
      <svg className="flex-none -rotate-90" width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} aria-hidden="true">
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS} fill="none" strokeWidth={RING_STROKE} className="stroke-(--tint)" />
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS} fill="none" strokeWidth={RING_STROKE} strokeLinecap="round"
          strokeDasharray={`${share * RING_LENGTH} ${RING_LENGTH}`} className={cn('[transition:stroke-dasharray_0.6s_var(--liquid-settle)] motion-reduce:transition-none', over ? 'stroke-negative' : 'stroke-accent')} />
      </svg>
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <b className={cn(AMOUNT, 'text-[1.125rem] font-action')} data-secret>
          <MoneyFlow amount={Number(summary.expense)} currency={summary.currency} language={language} memoryKey={`pulse:${summary.currency}:${summary.from}`} /> {strings.homeSpent}
        </b>
        <span className={cn(CAPTION, over && 'text-negative')} data-secret>{caption(summary, language)}</span>
      </span>
      <span className="text-muted" aria-hidden="true"><ChevronRightIcon /></span>
    </button>
  )
}
