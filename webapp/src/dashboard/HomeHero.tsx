import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import type { MonthSummary } from '../api/types'
import { formatDayLabel, formatMoney, parseLocalDate } from '../format'
import { FULL_PERCENT, percentOf } from '../percent'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { PlusIcon } from '../ui/icons'
import { prefersLessMotion } from '../ui/motion'
import { MoneyFlow } from '../ui/MoneyFlow'
import { tourTarget } from '../onboarding/tourTarget'
import { type HeroSlide, HERO_SLIDES, loadHeroSlide, saveHeroSlide } from './heroSlide'
import { dayBars, todaySpend } from './homeMath'
import { cn } from '../ui/cn'
import { AMOUNT, CAPTION } from '../ui/textStyles'

const NEGATIVE = 'negative'
const CAP = 'm-0 text-lg text-muted shorter:text-sm'
const NOTE = 'm-0 mt-2 text-md leading-[1.4] text-muted'
const DOT = "grid size-6 cursor-pointer place-items-center border-0 bg-transparent p-0 before:size-1.5 before:rounded-pill before:bg-(--tint) before:[transition:transform_var(--appear),background-color_var(--appear)] before:content-[''] motion-reduce:before:transition-none"

const SCROLL_SETTLE_MS = 80
const AUTO_ADVANCE_MS = 6000
const IDLE_AFTER_TOUCH_MS = 12000
const MIN_BAR_PERCENT = 6
const MONTH_FORMAT: Intl.DateTimeFormatOptions = { month: 'long' }

const slideOffsets = (element: HTMLDivElement): number[] => {
  const slides = Array.from(element.children) as HTMLElement[]
  const first = slides[0]?.offsetLeft ?? 0
  return slides.map((slide) => slide.offsetLeft - first)
}

const slideIndexAt = (element: HTMLDivElement): number => {
  const offsets = slideOffsets(element)
  const distances = offsets.map((offset) => Math.abs(offset - element.scrollLeft))
  return distances.indexOf(Math.min(...distances))
}

const scrollToSlide = (element: HTMLDivElement, index: number, smooth: boolean) => {
  const offset = slideOffsets(element)[index]
  if (offset === undefined) return
  if (smooth) element.scrollTo({ left: offset, behavior: 'smooth' })
  else element.scrollLeft = offset
}

export function HomeHero({ summary, language, onAddIncome }: {
  summary: MonthSummary
  language: string
  onAddIncome: () => void
}) {
  const track = useRef<HTMLDivElement>(null)
  const touchedAt = useRef(0)
  const autoScrolling = useRef(false)
  const [current, setCurrent] = useState<HeroSlide>(loadHeroSlide)
  const today = new Date()

  useEffect(() => {
    const element = track.current
    if (element) scrollToSlide(element, HERO_SLIDES.indexOf(loadHeroSlide()), false)
  }, [])

  useEffect(() => {
    const element = track.current
    if (!element) return undefined
    let timer = 0
    const settle = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const slide = HERO_SLIDES[slideIndexAt(element)] ?? HERO_SLIDES[0]
        setCurrent(slide)
        if (!autoScrolling.current) saveHeroSlide(slide)
        autoScrolling.current = false
      }, SCROLL_SETTLE_MS)
    }
    element.addEventListener('scroll', settle, { passive: true })
    return () => {
      window.clearTimeout(timer)
      element.removeEventListener('scroll', settle)
    }
  }, [])

  useEffect(() => {
    if (prefersLessMotion()) return undefined
    const timer = window.setInterval(() => {
      const element = track.current
      if (!element || document.visibilityState === 'hidden' || Date.now() - touchedAt.current < IDLE_AFTER_TOUCH_MS) return
      autoScrolling.current = true
      scrollToSlide(element, (slideIndexAt(element) + 1) % HERO_SLIDES.length, true)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [])

  const show = (slide: HeroSlide) => {
    const element = track.current
    if (!element) return
    scrollToSlide(element, HERO_SLIDES.indexOf(slide), !prefersLessMotion())
    setCurrent(slide)
    saveHeroSlide(slide)
  }
  const markTouched = () => {
    touchedAt.current = Date.now()
  }

  const slides: Record<HeroSlide, ReactNode> = {
    today: <TodaySlide summary={summary} language={language} today={today} onAddIncome={onAddIncome} />,
    month: <MonthSlide summary={summary} language={language} today={today} />,
  }

  return (
    <section
      className="flex flex-col gap-2.5"
      {...tourTarget('summary')}
      aria-roledescription="carousel"
      aria-label={strings.homeSummaryLabel}
      onPointerDown={markTouched}
      onTouchStart={markTouched}
      onFocus={markTouched}
    >
      <div className="-mx-gutter -mt-1 flex snap-x snap-mandatory scroll-px-gutter items-stretch gap-2.5 overflow-x-auto overscroll-x-contain px-gutter pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" ref={track}>
        {HERO_SLIDES.map((slide, index) => (
          <div key={slide} className="glass flex flex-[0_0_calc(100%-2rem)] snap-start flex-col gap-1.5 rounded-[2rem] px-[1.375rem] pt-[1.375rem] pb-[1.125rem] short:rounded-[1.75rem] short:px-[1.125rem] short:pt-4 short:pb-3.5 shorter:gap-1 shorter:rounded-[1.5rem] shorter:px-4 shorter:pt-3.5 shorter:pb-3" role="group" aria-roledescription="slide" aria-label={strings.homeSlideNames[index]}>
            {slides[slide]}
          </div>
        ))}
      </div>
      <div className="-mt-[1.6875rem] -mb-[0.5625rem] flex justify-center gap-1">
        {HERO_SLIDES.map((slide, index) => (
          <button
            key={slide}
            type="button"
            className={cn(DOT, slide === current && 'before:bg-text before:[transform:scaleX(3)]')}
            aria-label={strings.homeSlideNames[index]}
            aria-current={slide === current}
            onClick={() => show(slide)}
          />
        ))}
      </div>
    </section>
  )
}

function HeroAmount({ amount, summary, language }: { amount: number; summary: MonthSummary; language: string }) {
  return (
    <p className={cn(AMOUNT, 'font-hero m-0 text-[2.875rem] leading-[1.05] tracking-[-0.02em] short:text-[2.25rem] shorter:text-[1.875rem]')} data-secret>
      <MoneyFlow amount={amount} currency={summary.currency} language={language} memoryKey={`${summary.currency}:${summary.from}`} />
    </p>
  )
}

function Stat({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <span className="flex flex-1 flex-col gap-0.5 text-sm text-muted shorter:text-xs">
      <span>{label}</span>
      <b className={cn(AMOUNT, 'text-[1.1875rem] short:text-[1.0625rem] shorter:text-lg', tone === NEGATIVE ? 'text-negative' : 'text-text')} data-secret>{value}</b>
    </span>
  )
}

function TodaySlide({ summary, language, today, onAddIncome }: {
  summary: MonthSummary
  language: string
  today: Date
  onAddIncome: () => void
}) {
  const { spent, norm } = todaySpend(summary, today)
  const money = (amount: number) => formatMoney(String(amount), summary.currency, language)
  const over = norm !== null && spent > norm
  return (
    <>
      <p className={CAP}>{strings.homeTodayTitle}</p>
      <HeroAmount amount={spent} summary={summary} language={language} />
      {norm === null
        ? (
          <>
            <p className={NOTE} data-secret>{strings.homeSafeEmpty}</p>
            <button type="button" className="glass pressable mt-3 inline-flex min-h-touch items-center gap-1 self-start rounded-pill px-[1.125rem] font-action text-accent" onClick={onAddIncome}>
              <PlusIcon />{strings.homeAddIncome}
            </button>
          </>
        )
        : (
          <>
            <span className="mt-3.5 mb-2 block h-2.5 overflow-hidden rounded-[0.3125rem] bg-(--tint) short:mt-2.5 short:mb-1.5 short:h-2 shorter:mt-1.5 shorter:mb-1 shorter:h-1.5" aria-hidden="true">
              <i className={cn('block h-full rounded-[inherit]', over ? 'bg-negative' : 'bg-accent')} style={{ width: `${Math.min(FULL_PERCENT, percentOf(spent, norm))}%` }} />
            </span>
            <span className="flex gap-2.5">
              {over
                ? <Stat label={strings.homeTodayOver} value={money(spent - norm)} tone="negative" />
                : <Stat label={strings.homeTodayLeft} value={money(norm - spent)} />}
              <Stat label={strings.homeTodayNorm} value={money(norm)} />
            </span>
          </>
        )}
    </>
  )
}

function MonthSlide({ summary, language, today }: { summary: MonthSummary; language: string; today: Date }) {
  const money = (amount: string) => formatMoney(amount, summary.currency, language)
  const monthName = parseLocalDate(summary.to).toLocaleDateString(language, MONTH_FORMAT)
  return (
    <>
      <p className={cn(CAP, 'first-letter:uppercase')}>{monthName}</p>
      <HeroAmount amount={Number(summary.expense)} summary={summary} language={language} />
      <DayBars summary={summary} language={language} today={today} />
      <MonthStats summary={summary} money={money} />
    </>
  )
}

function MonthStats({ summary, money }: { summary: MonthSummary; money: (amount: string) => string }) {
  if (Number(summary.income) <= 0) return <p className={NOTE} data-secret>{strings.homeNoIncome}</p>
  const net = Number(summary.net)
  if (net < 0) return <p className={cn(NOTE, 'font-action text-negative')} data-secret>{strings.monthOverspent(money(String(-net)))}</p>
  return (
    <span className="flex gap-2.5">
      <Stat label={strings.homeMonthIncome} value={money(summary.income)} />
      <Stat label={strings.homeMonthLeft} value={money(summary.net)} />
    </span>
  )
}

function DayBars({ summary, language, today }: { summary: MonthSummary; language: string; today: Date }) {
  const bars = dayBars(summary, today)
  const highest = Math.max(1, ...bars.map((bar) => bar.total))
  const [active, setActive] = useState<number | null>(null)
  const pastBars = bars.filter((bar) => !bar.isFuture).length

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.min(pastBars - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * bars.length)))
    if (index !== active) selectionTick()
    setActive(index)
  }

  const bar = active === null ? null : bars[active]
  return (
    <div className="relative mx-0 mt-3 mb-1 flex flex-col gap-1 short:mt-2 short:mb-0.5 shorter:mt-1 shorter:mb-0" role="img" aria-label={strings.homeChartLabel}>
      <span className={cn(CAPTION, AMOUNT, 'absolute top-0 left-0')} data-secret aria-live="polite">
        {bar ? `${formatDayLabel(bar.date, today, language)}, ${formatMoney(String(bar.total), summary.currency, language)}` : ''}
      </span>
      <div
        className="flex h-11 cursor-crosshair touch-pan-y items-end gap-[3px] short:h-8 shorter:h-6"
        onPointerDown={(event) => {
          event.stopPropagation()
          event.currentTarget.setPointerCapture?.(event.pointerId)
          pick(event)
        }}
        onPointerMove={(event) => active !== null && pick(event)}
        onPointerUp={() => setActive(null)}
        onPointerCancel={() => setActive(null)}
      >
        {bars.map((day, index) => (
          <span
            key={day.date}
            className={cn('flex-1 rounded-[3px] bg-accent', day.isFuture && 'bg-(--tint)', index === active && 'bg-text')}
            style={{ height: `${day.isFuture ? MIN_BAR_PERCENT : Math.max(MIN_BAR_PERCENT, percentOf(day.total, highest))}%` }}
          />
        ))}
      </div>
    </div>
  )
}
