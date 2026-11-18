import type { Currency, MonthPair } from '../api/types'
import { formatMoney, formatMonthTitle, formatSignedPercent } from '../format'
import { strings } from '../strings'
import { percentOf } from '../percent'
import { Meter } from '../ui/Meter'
import { ReportFrame } from './ReportFrame'
import type { ReportContext } from './ReportsScreen'
import { fetchComparison } from './reportsApi'
import { cn } from '../ui/cn'
import { CARD, REPORT_STACK } from '../ui/styles'
import { AMOUNT, CAPTION, SECTION_TITLE } from '../ui/textStyles'
import { ROW_TITLE } from '../ui/rowStyles'
import { useMonthReport } from './useMonthReport'
import { SPLIT_ROW } from './reportStyles'
import { EmptyMonth } from './AnalyticsView'

export function ComparisonView({ context }: { context: ReportContext }) {
  const report = useMonthReport('comparison', fetchComparison, context)
  return (
    <ReportFrame report={report} context={context}>
      {(data) => {
        const months = { previous: data.previousMonth, current: data.month }
        const empty = [data.expense, data.income].every((pair) => Number(pair.previous) === 0 && Number(pair.current) === 0)
        if (empty) return <EmptyMonth context={context} />
        return (
          <section className={REPORT_STACK}>
            <ComparisonCard title={strings.comparisonExpense} pair={data.expense} months={months} currency={data.currency} language={context.me.language} lowerIsBetter />
            <ComparisonCard title={strings.comparisonIncome} pair={data.income} months={months} currency={data.currency} language={context.me.language} />
          </section>
        )
      }}
    </ReportFrame>
  )
}

function ComparisonCard({ title, pair, months, currency, language, lowerIsBetter = false }: {
  title: string
  pair: MonthPair
  months: { previous: string; current: string }
  currency: Currency
  language: string
  lowerIsBetter?: boolean
}) {
  const previous = Number(pair.previous)
  const current = Number(pair.current)
  const max = Math.max(previous, current)
  const change = previous > 0 ? Math.round(((current - previous) / previous) * 100) : null
  const better = change !== null && change !== 0 && (change < 0) === lowerIsBetter
  const tone = change === null || change === 0 ? CAPTION : better ? 'text-accent' : 'text-negative'
  return (
    <article className={CARD}>
      <header className={SPLIT_ROW}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        {change !== null && <span className={cn(ROW_TITLE, tone)}>{formatSignedPercent(change)}</span>}
      </header>
      {[
        { month: months.previous, value: previous, color: 'var(--accent-soft)' },
        { month: months.current, value: current, color: 'var(--accent)' },
      ].map((bar) => (
        <div key={bar.month} className="flex flex-col gap-1.5">
          <span className={SPLIT_ROW}>
            <span className={CAPTION}>{formatMonthTitle(bar.month, language)}</span>
            <span className={AMOUNT}>{formatMoney(String(bar.value), currency, language)}</span>
          </span>
          <Meter percent={percentOf(bar.value, max)} color={bar.color} />
        </div>
      ))}
    </article>
  )
}
