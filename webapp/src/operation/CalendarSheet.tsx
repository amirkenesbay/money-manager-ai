import { Suspense, useState } from 'react'
import { formatDayLabel } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { lazyNamed } from '../ui/lazyNamed'
import { loadCalendar } from './calendarLoader'

const Calendar = lazyNamed(loadCalendar, 'Calendar')

export function CalendarSheet({ value, max, language, onPick, onClose }: {
  value: string
  max: string
  language: string
  onPick: (date: string) => void
  onClose: () => void
}) {
  const [picked, setPicked] = useState(value)
  return (
    <Sheet label={strings.calendarLabel} onClose={onClose}>
      <Suspense fallback={null}>
        <Calendar value={picked} max={max} language={language} onChange={setPicked} />
      </Suspense>
      <Button onClick={() => onPick(picked)}>{strings.confirmDate(formatDayLabel(picked, new Date(), language).toLowerCase())}</Button>
    </Sheet>
  )
}
