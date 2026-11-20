import { useState } from 'react'
import type { AnalyticsReport } from '../api/types'
import { formatDayLabel, formatMoney, formatMonthTitle } from '../format'
import { strings } from '../strings'
import { StateView } from '../ui/StateView'
import { Button } from '../ui/Button'
import { percentOf } from '../percent'
import { chartColor } from './chartMath'
import { RingChart } from './charts'
import { ReportFrame } from './ReportFrame'
import type { ReportContext } from './ReportsScreen'
import { fetchAnalytics } from './reportsApi'
import { cn } from '../ui/cn'
import { REPORT_STACK } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { ROW_TITLE } from '../ui/rowStyles'
import { useMonthReport } from './useMonthReport'
import { selectionTick } from '../telegram/haptics'

const EMPTY_REPORT_ICON = '📊'

export function AnalyticsView({ context }: { context: ReportContext }) {
  const report = useMonthReport('analytics', fetchAnalytics, context)
  return <ReportFrame report={report} context={context}>{(data) => <Analytics report={data} context={context} />}</ReportFrame>
}

function Analytics({ report, context }: { report: AnalyticsReport; context: ReportContext }) {
  const { language } = context.me
  const [selected, setSelected] = useState<number | null>(null)
  const money = (amount: string | number) => formatMoney(String(amount), report.currency, language)
  if (report.operationCount === 0) return <EmptyMonth context={context} />
  const expense = Number(report.expense)
  const topTotal = report.topExpenses.reduce((sum, category) => sum + Number(category.total), 0)
  const slices = [
    ...report.topExpenses.map((category) => ({ name: `${category.icon} ${category.name}`, value: Number(category.total) })),
    ...(expense - topTotal > 0 ? [{ name: strings.otherCategories, value: expense - topTotal }] : []),
  ]
  const monthTitle = formatMonthTitle(report.month, language)
  const focused = selected === null ? null : slices[selected]
  const toggle = (index: number) => {
    selectionTick()
    setSelected((current) => (current === index ? null : index))
  }
  return (
    <section className={REPORT_STACK}>
      <RingChart values={slices.map((slice) => slice.value)} label={strings.expensesByCategory(monthTitle)} selected={selected}>
        <span className={CAPTION}>{focused ? focused.name : strings.expensesLabel}</span>
        <span className={cn(AMOUNT, 'font-hero text-[1.125rem]')}>{money(focused ? focused.value : expense)}</span>
      </RingChart>
      <ul className="glass m-0 flex list-none flex-col rounded-[1.5rem] px-3 py-1">
        {slices.map((slice, index) => (
          <li key={slice.name} className="border-line not-first:border-t">
            <button type="button" className="group pressable flex min-h-13 w-full items-center gap-2.5 border-0 bg-transparent px-1 py-0 text-left text-inherit [font:inherit]" aria-pressed={selected === index} onClick={() => toggle(index)}>
              <span className="size-3 shrink-0 rounded-sm" style={{ background: chartColor(index) }} aria-hidden="true" />
              <span className="min-w-0 grow truncate font-label group-aria-pressed:text-accent">{slice.name}</span>
              <span className={cn(CAPTION, 'w-11 text-right')}>{Math.round(percentOf(slice.value, expense))}%</span>
              <span className={AMOUNT}>{money(slice.value)}</span>
            </button>
          </li>
        ))}
      </ul>
      <dl className="glass m-0 flex flex-col gap-3 rounded-[1.5rem] px-[1.125rem] py-4">
        {report.maxExpense && (
          <Fact label={strings.maxExpense} value={`${report.maxExpense.icon} ${money(report.maxExpense.amount)}, ${formatDayLabel(report.maxExpense.date, new Date(), language)}`} />
        )}
        {report.mostExpensiveDay && (
          <Fact label={strings.mostExpensiveDay} value={`${formatDayLabel(report.mostExpensiveDay.date, new Date(), language)}, ${money(report.mostExpensiveDay.total)}`} />
        )}
      </dl>
    </section>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className={CAPTION}>{label}</dt>
      <dd className={cn(ROW_TITLE, 'm-0')}>{value}</dd>
    </div>
  )
}

export function EmptyMonth({ context }: { context: ReportContext }) {
  return (
    <StateView icon={EMPTY_REPORT_ICON} title={strings.reportEmpty(formatMonthTitle(context.month, context.me.language))} body={strings.reportEmptyHint}>
      <Button variant="secondary" size="small" onClick={context.onAddOperation}>{strings.addFirstOperation}</Button>
    </StateView>
  )
}

