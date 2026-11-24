import { DayPicker, type DayPickerLocale } from 'react-day-picker'
import { enUS, kk, ru } from 'react-day-picker/locale'
import { formatMonthTitle, parseLocalDate, toIsoDate, toIsoMonth } from '../format'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/icons'
import { MONTH_ARROW, MONTH_TITLE } from '../ui/styles'
import { CAPTION } from '../ui/textStyles'
import { selectionTick } from '../telegram/haptics'

const MONDAY = 1
const LOCALES: Record<string, Partial<DayPickerLocale>> = { ru, kk, en: enUS }

const CLASS_NAMES = {
  root: 'relative',
  months: 'relative -mx-2 overflow-x-clip px-2',
  month: 'flex flex-col gap-3',
  nav: '',
  button_previous: cn(MONTH_ARROW, 'absolute top-0 left-0'),
  button_next: cn(MONTH_ARROW, 'absolute top-0 right-0'),
  month_caption: cn(MONTH_TITLE, 'flex min-h-touch items-center justify-center px-14'),
  month_grid: '-m-1.5 w-[calc(100%+0.75rem)] border-separate border-spacing-1.5 text-center',
  weekday: cn(CAPTION, 'font-medium'),
  day: 'group p-0',
  day_button: 'min-h-touch w-full rounded-[0.875rem] border-0 bg-glass p-0 text-sm font-action text-text backdrop-glass [transition:transform_0.12s_ease,background-color_0.2s_ease] active:[transform:scale(0.94)] motion-reduce:transition-none group-[.is-today:not(.is-selected)]:text-accent group-[.is-selected]:bg-glass-accent group-[.is-selected]:text-on-glass-accent group-[.is-selected]:shadow-glass-accent group-[.is-disabled]:cursor-default group-[.is-disabled]:text-line group-[.is-outside]:cursor-default group-[.is-outside]:text-line',
}

const MODIFIER_CLASSES = { selected: 'is-selected', today: 'is-today', disabled: 'is-disabled', outside: 'is-outside' }

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function Chevron({ orientation }: { orientation?: 'up' | 'down' | 'left' | 'right' }) {
  return orientation === 'left' ? <ChevronLeftIcon /> : <ChevronRightIcon />
}

export function Calendar({ value, max, language, onChange }: {
  value: string
  max: string
  language: string
  onChange: (date: string) => void
}) {
  const latest = parseLocalDate(max)
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'short' })
  const dayLabel = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <DayPicker
      mode="single"
      required
      animate
      selected={parseLocalDate(value)}
      defaultMonth={parseLocalDate(value)}
      onSelect={(date) => { selectionTick(); onChange(toIsoDate(date)) }}
      onMonthChange={selectionTick}
      endMonth={latest}
      disabled={{ after: latest }}
      weekStartsOn={MONDAY}
      locale={LOCALES[language] ?? ru}
      navLayout="around"
      classNames={CLASS_NAMES}
      modifiersClassNames={MODIFIER_CLASSES}
      components={{ Chevron }}
      formatters={{
        formatCaption: (month) => formatMonthTitle(toIsoMonth(month), language),
        formatWeekdayName: (date) => capitalized(weekday.format(date)),
      }}
      labels={{
        labelPrevious: () => strings.previousMonth,
        labelNext: () => strings.nextMonth,
        labelDayButton: (date) => dayLabel.format(date),
      }}
    />
  )
}
