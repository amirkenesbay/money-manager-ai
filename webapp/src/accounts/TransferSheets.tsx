import type { Currency } from '../api/types'
import { CalendarSheet } from '../operation/CalendarSheet'
import { CommentField, DateSheet } from '../operation/FormSheets'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { SHEET_TITLE } from '../ui/textStyles'
import { AccountPickerSheet } from './AccountPickerSheet'
import type { Owners } from './owners'
import type { TransferForm } from './useTransferForm'

export type TransferSheet = 'from' | 'to' | 'date' | 'calendar' | 'note'

export function TransferSheets({ sheet, form, owners, currency, language, quickDates, onOpen, onClose }: {
  sheet: TransferSheet | null
  form: TransferForm
  owners: Owners | null
  currency: Currency
  language: string
  quickDates: string[]
  onOpen: (sheet: TransferSheet) => void
  onClose: () => void
}) {
  if (sheet === 'from' || sheet === 'to') {
    const picking = sheet === 'from'
    return (
      <AccountPickerSheet
        title={picking ? strings.accountFrom : strings.accountTo}
        accounts={form.list}
        owners={owners}
        selectedId={picking ? form.fromId : form.toId}
        excludedId={picking ? undefined : form.fromId}
        currency={currency}
        language={language}
        onPick={(account) => {
          selectionTick()
          if (picking) form.pickFrom(account)
          else form.pickTo(account)
          onClose()
        }}
        onClose={onClose}
      />
    )
  }
  if (sheet === 'note') {
    return (
      <Sheet label={strings.commentLabel} onClose={onClose}>
        <h2 className={SHEET_TITLE}>{strings.commentLabel}</h2>
        <CommentField value={form.note} onChange={form.setNote} />
        <Button onClick={onClose}>{strings.done}</Button>
      </Sheet>
    )
  }
  if (sheet === 'date') return <DateSheet value={form.date} quickDates={quickDates} onPick={form.setDate} onOpenCalendar={() => onOpen('calendar')} onClose={onClose} />
  if (sheet === 'calendar') return <CalendarSheet value={form.date} max={quickDates[0]} language={language} onPick={(picked) => { form.setDate(picked); onClose() }} onClose={onClose} />
  return null
}
