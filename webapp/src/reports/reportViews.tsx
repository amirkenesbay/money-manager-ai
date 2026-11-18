import { useCallback, useState } from 'react'
import type { AnalyticsReport, CategoryMonth, Currency, MemberAmount, MonthPair } from '../api/types'
import { useAsync } from '../api/useAsync'
import { useCategories } from '../categories/useCategories'
import { formatCompactMoney, formatDayLabel, formatMoney, formatMonthShort, formatMonthTitle, initialOf } from '../format'
import { strings } from '../strings'
import { ChipSelect } from '../ui/ChipSelect'
import { StateView } from '../ui/StateView'
import { Button } from '../ui/Button'
import { percentOf } from '../percent'
import { Meter } from '../ui/Meter'
import { chartColor } from './chartMath'
import { MonthBars, RingChart } from './charts'
import { ReportFrame } from './ReportFrame'
import type { ReportContext } from './ReportsScreen'
import { fetchAnalytics, fetchCategoryReport, fetchComparison, fetchMembers } from './reportsApi'
import { cn } from '../ui/cn'
import { CARD, REPORT_STACK } from '../ui/styles'
import { AMOUNT, CAPTION, SECTION_TITLE } from '../ui/textStyles'
import { ICON_CIRCLE, ROWS, ROW_TITLE } from '../ui/rowStyles'

const SPLIT_ROW = 'flex items-center justify-between gap-3'

const EMPTY_REPORT_ICON = '📊'

function useMonthReport<T>(kind: string, fetcher: (groupId: string, month: string, signal: AbortSignal) => Promise<T>, context: ReportContext) {
  const { group, month } = context
  const load = useCallback((signal: AbortSignal) => fetcher(group.id, month, signal), [fetcher, group.id, month])
  return useAsync(load, `report:${kind}:${group.id}:${month}`)
}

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
  const toggle = (index: number) => setSelected((current) => (current === index ? null : index))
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

function EmptyMonth({ context }: { context: ReportContext }) {
  return (
    <StateView icon={EMPTY_REPORT_ICON} title={strings.reportEmpty(formatMonthTitle(context.month, context.me.language))} body={strings.reportEmptyHint}>
      <Button variant="secondary" size="small" onClick={context.onAddOperation}>{strings.addFirstOperation}</Button>
    </StateView>
  )
}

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
        {change !== null && <span className={cn(ROW_TITLE, tone)}>{`${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change)}%`}</span>}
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

export function MembersView({ context }: { context: ReportContext }) {
  const report = useMonthReport('members', fetchMembers, context)
  const { group, me } = context
  return (
    <ReportFrame report={report} context={context}>
      {(data) => (
        <section className={REPORT_STACK}>
          <p className={CAPTION}>{strings.membersCaption(group.name)}</p>
          {group.type === 'PERSONAL' && <p className={CAPTION}>{strings.membersSolo}</p>}
          {data.expenseByMember.length === 0
            ? <p className={CAPTION}>{strings.membersEmpty}</p>
            : <MemberCards members={data.expenseByMember} currency={data.currency} language={me.language} />}
        </section>
      )}
    </ReportFrame>
  )
}

function MemberCards({ members, currency, language }: { members: MemberAmount[]; currency: Currency; language: string }) {
  const max = Math.max(...members.map((member) => Number(member.total)))
  return (
    <ul className={ROWS}>
      {members.map((member) => (
        <li key={member.name} className={CARD}>
          <span className={SPLIT_ROW}>
            <span className={cn(ICON_CIRCLE, 'font-action text-accent')} aria-hidden="true">{initialOf(member.name)}</span>
            <span className={cn(ROW_TITLE, 'min-w-0 grow truncate')}>{member.name}</span>
            <span className={AMOUNT}>{formatMoney(member.total, currency, language)}</span>
          </span>
          <Meter percent={percentOf(Number(member.total), max)} />
        </li>
      ))}
    </ul>
  )
}

export function CategoryView({ context }: { context: ReportContext }) {
  const { group } = context
  const categories = useCategories(group.id)
  const [selected, setSelected] = useState<string | null>(null)

  if (categories.state.status !== 'ready') {
    return <ReportFrame report={categories} context={context}>{() => null}</ReportFrame>
  }
  const expenseCategories = categories.state.data.filter((category) => category.type === 'EXPENSE')
  if (expenseCategories.length === 0) return <p className={CAPTION}>{strings.noExpenseCategories}</p>
  const categoryId = selected ?? expenseCategories[0].id
  return (
    <section className={REPORT_STACK}>
      <ChipSelect
        label={strings.categoryFilterLabel}
        value={categoryId}
        options={expenseCategories.map((category) => ({ value: category.id, label: `${category.icon} ${category.name}` }))}
        onChange={setSelected}
      />
      <CategoryHistory key={categoryId} categoryId={categoryId} context={context} />
    </section>
  )
}

function CategoryHistory({ categoryId, context }: { categoryId: string; context: ReportContext }) {
  const { group, me } = context
  const load = useCallback((signal: AbortSignal) => fetchCategoryReport(group.id, categoryId, signal), [group.id, categoryId])
  const report = useAsync(load, `report:category:${group.id}:${categoryId}`)
  return (
    <ReportFrame report={report} context={context}>
      {(data) => <CategoryMonths months={data.months} title={`${data.icon} ${data.name}`} currency={data.currency} language={me.language} />}
    </ReportFrame>
  )
}

function CategoryMonths({ months, title, currency, language }: { months: CategoryMonth[]; title: string; currency: Currency; language: string }) {
  const average = months.reduce((sum, month) => sum + Number(month.total), 0) / Math.max(months.length, 1)
  return (
    <>
      <MonthBars
        label={strings.categoryChart(title)}
        bars={months.map((month) => ({
          key: month.month,
          name: formatMonthShort(month.month, language),
          value: Number(month.total),
          caption: formatCompactMoney(Number(month.total), language),
        }))}
      />
      <p className={cn(SPLIT_ROW, 'px-1 text-sm')}>
        <span className={CAPTION}>{strings.categoryAverage}</span>
        <span className={AMOUNT}>{formatMoney(String(Math.round(average)), currency, language)}</span>
      </p>
    </>
  )
}
