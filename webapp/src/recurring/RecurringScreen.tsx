import { useCallback, useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { Group, Me, RecurringPayment } from '../api/types'
import { useAsync } from '../api/useAsync'
import { formatDayLabel, formatSignedMoney, joinMeta } from '../format'
import { updateMe } from '../me/meApi'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { EmptyCard } from '../ui/EmptyCard'
import { RepeatIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { Switch } from '../ui/Switch'
import type { Notify } from '../ui/useToast'
import { describeRepeat } from './recurrence'
import { fetchRecurring, setRecurringActive } from './recurringApi'
import { RecurringForm } from './RecurringForm'
import { cn } from '../ui/cn'
import type { ToastChange } from '../ui/Toast'
import { REMINDER_OPEN, REMINDER_ROW } from '../reminders/reminderStyles'
import { TOTALS_LINE } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { ICON_CIRCLE, ROWS, ROW_MAIN, ROW_MAIN_WRAP, ROW_TITLE, SWITCH_ROW } from '../ui/rowStyles'

const SKELETON_ROWS = 3

type Mode = { kind: 'list' } | { kind: 'form'; payment: RecurringPayment | null }

const paymentName = (payment: RecurringPayment): string => payment.description ?? payment.categoryName

export function RecurringScreen({ me, group, onMeChanged, notify, onBack }: {
  me: Me
  group: Group
  onMeChanged: (me: Me) => void
  notify: Notify
  onBack: () => void
}) {
  const load = useCallback((signal: AbortSignal) => fetchRecurring(group.id, signal), [group.id])
  const recurring = useAsync(load, `recurring:${group.id}`)
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  const [toggling, setToggling] = useState<string | null>(null)
  const items = recurring.state.status === 'ready' ? recurring.state.data.items : []
  const money = (type: RecurringPayment['type'], amount: string) => formatSignedMoney(type, amount, group.currency, me.language)

  const done = (title: string, change: ToastChange, payment: RecurringPayment) => {
    recurring.reload()
    setMode({ kind: 'list' })
    notify({ title, subject: { emoji: payment.categoryIcon, label: paymentName(payment), change } })
  }

  const toggle = async (payment: RecurringPayment, active: boolean) => {
    setToggling(payment.id)
    try {
      await setRecurringActive(group.id, payment.id, active)
      recurring.reload()
    } catch {
      notifyOutcome('error')
      notify({ tone: 'error', title: strings.toggleFailed })
    } finally {
      setToggling(null)
    }
  }

  const toggleHeadsUp = (enabled: boolean) => {
    updateMe({ recurringHeadsUp: enabled }).then(onMeChanged).catch(() => notify({ tone: 'error', title: strings.toggleFailed }))
  }

  if (mode.kind === 'form') {
    return (
      <RecurringForm
        group={group}
        payment={mode.payment}
        onBack={() => setMode({ kind: 'list' })}
        onSaved={(payment, created) => done(created ? strings.recurringCreatedToast : strings.recurringSavedToast, created ? 'saved' : 'changed', payment)}
        onDeleted={(payment) => done(strings.recurringDeletedToast, 'deleted', payment)}
      />
    )
  }
  return (
    <>
      <ScreenHeader title={strings.recurringTitle} onBack={onBack} />
      {recurring.state.status === 'loading' && <SkeletonRows count={SKELETON_ROWS} />}
      {recurring.state.status === 'error' && <LoadError message={recurring.state.message} onRetry={recurring.reload} />}
      {recurring.state.status === 'ready' && (items.length === 0
        ? <EmptyCard icon={<RepeatIcon />} title={strings.recurringEmptyTitle} body={strings.recurringEmptyHint} />
        : (
          <>
            <p className={TOTALS_LINE}>
              <span>{strings.recurringPerMonth(money('EXPENSE', recurring.state.data.monthlyExpense))}</span>
              {Number(recurring.state.data.monthlyIncome) > 0 && <span className={cn(AMOUNT, 'text-accent')}>{money('INCOME', recurring.state.data.monthlyIncome)}</span>}
            </p>
            <ul className={ROWS}>
              {items.map((payment) => (
                <li key={payment.id} className={REMINDER_ROW}>
                  <button type="button" className={REMINDER_OPEN} aria-label={`${strings.editRecurringTitle}: ${paymentName(payment)}`} onClick={() => setMode({ kind: 'form', payment })}>
                    <span className={cn(ICON_CIRCLE, !payment.active && 'text-muted')} aria-hidden="true">{payment.categoryIcon}</span>
                    <span className={ROW_MAIN}>
                      <span className={cn(ROW_TITLE, !payment.active && 'text-muted')}>{paymentName(payment)}</span>
                      <span className={cn(CAPTION, 'whitespace-normal')}>
                        {joinMeta([describeRepeat(payment), payment.active ? strings.recurringNext(formatDayLabel(payment.nextDate, new Date(), me.language)) : strings.recurringPaused])}
                      </span>
                    </span>
                    <span className={cn(AMOUNT, 'shrink-0 text-md', payment.type === 'INCOME' && 'text-accent')}>{money(payment.type, payment.amount)}</span>
                  </button>
                  <Switch
                    checked={payment.active}
                    label={strings.recurringToggleLabel(paymentName(payment))}
                    disabled={toggling === payment.id}
                    onChange={(active) => void toggle(payment, active)}
                  />
                </li>
              ))}
            </ul>
          </>
        ))}
      <div className={SWITCH_ROW}>
        <span className={ROW_MAIN_WRAP}>
          <span className={ROW_TITLE}>{strings.recurringHeadsUpLabel}</span>
        </span>
        <Switch checked={me.recurringHeadsUp} label={strings.recurringHeadsUpLabel} onChange={toggleHeadsUp} />
      </div>
      <BottomBar>
        <Button {...tourTarget('recurring-add')} onClick={() => setMode({ kind: 'form', payment: null })}>{strings.addRecurring}</Button>
        <ScreenTour hint="RECURRING" />
      </BottomBar>
    </>
  )
}
