import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { MonthSummary } from '../api/types'
import { strings } from '../strings'
import { prefersLessMotion } from '../ui/motion'
import { tourTarget } from '../onboarding/tourTarget'
import { type HeroSlide, HERO_SLIDES, loadHeroSlide, saveHeroSlide } from './heroSlide'
import { cn } from '../ui/cn'
import { TodaySlide, MonthSlide } from './HeroSlides'

const DOT = "grid size-6 cursor-pointer place-items-center border-0 bg-transparent p-0 before:size-1.5 before:rounded-pill before:bg-(--tint) before:[transition:transform_var(--appear),background-color_var(--appear)] before:content-[''] motion-reduce:before:transition-none"

const SCROLL_SETTLE_MS = 80
const AUTO_ADVANCE_MS = 6000
const IDLE_AFTER_TOUCH_MS = 12000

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

