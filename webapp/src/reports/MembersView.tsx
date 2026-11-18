import type { Currency, MemberAmount } from '../api/types'
import { formatMoney, initialOf } from '../format'
import { strings } from '../strings'
import { percentOf } from '../percent'
import { Meter } from '../ui/Meter'
import { ReportFrame } from './ReportFrame'
import type { ReportContext } from './ReportsScreen'
import { fetchMembers } from './reportsApi'
import { cn } from '../ui/cn'
import { CARD, REPORT_STACK } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { ICON_CIRCLE, ROWS, ROW_TITLE } from '../ui/rowStyles'
import { useMonthReport } from './useMonthReport'
import { SPLIT_ROW } from './reportStyles'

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
