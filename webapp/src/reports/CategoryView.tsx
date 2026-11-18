import { useCallback, useState } from 'react'
import type { CategoryMonth, Currency } from '../api/types'
import { useAsync } from '../api/useAsync'
import { useCategories } from '../categories/useCategories'
import { formatCompactMoney, formatMoney, formatMonthShort } from '../format'
import { strings } from '../strings'
import { ChipSelect } from '../ui/ChipSelect'
import { MonthBars } from './charts'
import { ReportFrame } from './ReportFrame'
import type { ReportContext } from './ReportsScreen'
import { fetchCategoryReport } from './reportsApi'
import { cn } from '../ui/cn'
import { REPORT_STACK } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { SPLIT_ROW } from './reportStyles'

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
