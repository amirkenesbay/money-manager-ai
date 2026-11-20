import { AskChip } from '../ask/AskChip'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import { useHorizontalSwipe } from '../ui/useHorizontalSwipe'
import { useState } from 'react'
import type { Group, Me } from '../api/types'
import { formatMonthName, formatMonthTitle, formatPeriod, shiftMonth } from '../format'
import { strings } from '../strings'
import type { ReportTab } from './reportTabs'
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/icons'
import { Segmented } from '../ui/Segmented'
import { AnalyticsView } from './AnalyticsView'
import { CategoryView } from './CategoryView'
import { ComparisonView } from './ComparisonView'
import { MembersView } from './MembersView'
import { currentPeriodMonth, isCalendarMonth, monthRange } from '../operations/periods'
import { MONTH_ARROW, MONTH_TITLE } from '../ui/styles'
import { TITLE } from '../ui/textStyles'
import { selectionTick } from '../telegram/haptics'

const REPORT_TABS: ReportTab[] = ['analytics', 'comparison', 'members', 'category']

export interface ReportContext {
  me: Me
  group: Group
  month: string
  onAddOperation: () => void
  onBackToCurrentMonth: () => void
}

export function ReportsScreen({ me, group, initialMonth = null, onAddOperation, onAsk }: {
  me: Me
  group: Group
  initialMonth?: string | null
  onAddOperation: () => void
  onAsk: (question: string) => void
}) {
  const currentMonth = currentPeriodMonth(new Date(), group.monthStartDay)
  const [tab, setTab] = useState<ReportTab>('analytics')
  const [month, setMonth] = useState(() => (initialMonth !== null && initialMonth <= currentMonth ? initialMonth : currentMonth))
  const changeMonth = (next: string) => {
    selectionTick()
    setMonth(next)
  }
  const context: ReportContext = { me, group, month, onAddOperation, onBackToCurrentMonth: () => setMonth(currentMonth) }
  const swipe = useHorizontalSwipe(
    () => tab !== 'category' && month < currentMonth && changeMonth(shiftMonth(month, 1)),
    () => tab !== 'category' && changeMonth(shiftMonth(month, -1)),
  )

  return (
    <>
      <h1 className={TITLE}>{strings.reportsTitle}</h1>
      <div {...tourTarget('reports-tabs')}>
        <Segmented label={strings.reportTabsLabel} options={REPORT_TABS} value={tab} optionKey={(option) => option} optionLabel={strings.reportTab} onChange={setTab} />
      </div>
      <ScreenTour hint="REPORTS" />
      {tab === 'category'
        ? <p className={MONTH_TITLE}>{strings.categoryPeriod}</p>
        : (
          <>
            <MonthNav tab={tab} month={month} currentMonth={currentMonth} startDay={group.monthStartDay} language={me.language} onChange={changeMonth} />
          </>
        )}
      <div className="flex touch-pan-y flex-col gap-3.5" {...tourTarget('reports-body')} {...swipe}>
        <ReportBody key={`${group.id}-${tab}-${month}`} tab={tab} context={context} />
      </div>
      {tab !== 'category' && <AskChip place="reports" question={strings.askReportsChip} onAsk={onAsk} />}
    </>
  )
}

function MonthNav({ tab, month, currentMonth, startDay, language, onChange }: {
  tab: ReportTab
  month: string
  currentMonth: string
  startDay: number
  language: string
  onChange: (month: string) => void
}) {
  const title = tab === 'comparison'
    ? strings.comparisonPeriod(formatMonthName(shiftMonth(month, -1), language), formatMonthName(month, language))
    : monthTitle(month, startDay, language)
  return (
    <div className="flex items-center justify-between gap-2" {...tourTarget('reports-month')}>
      <button type="button" className={MONTH_ARROW} aria-label={strings.previousMonth} onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeftIcon />
      </button>
      <span className={MONTH_TITLE} aria-live="polite">{title}</span>
      <button type="button" className={MONTH_ARROW} aria-label={strings.nextMonth} disabled={month >= currentMonth} onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronRightIcon />
      </button>
    </div>
  )
}

function monthTitle(month: string, startDay: number, language: string): string {
  const range = monthRange(month, startDay)
  return isCalendarMonth(range) ? formatMonthTitle(month, language) : formatPeriod(range.from, range.to, language)
}

function ReportBody({ tab, context }: { tab: ReportTab; context: ReportContext }) {
  switch (tab) {
    case 'analytics':
      return <AnalyticsView context={context} />
    case 'comparison':
      return <ComparisonView context={context} />
    case 'members':
      return <MembersView context={context} />
    case 'category':
      return <CategoryView context={context} />
  }
}
