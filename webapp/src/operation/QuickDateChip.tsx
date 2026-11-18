import { tourTarget } from '../onboarding/tourTarget'
import { strings } from '../strings'
import { Chip } from '../ui/Chip'
import { dateChipLabel } from './dateChip'

export function QuickDateChip({ date, quickDates, language, className, onClick }: {
  date: string
  quickDates: string[]
  language: string
  className: string
  onClick: () => void
}) {
  const label = dateChipLabel(date, quickDates, language)
  return (
    <Chip className={className} {...tourTarget('form-date')} aria-label={`${strings.dateLabel}: ${label}`} onClick={onClick}>
      {label}
    </Chip>
  )
}
