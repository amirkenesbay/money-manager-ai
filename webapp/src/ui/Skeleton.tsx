import type { CSSProperties } from 'react'
import { strings } from '../strings'
import { cn } from './cn'
import { TAB_BAR, TAB_DOCK } from './tabBarStyles'
import { RING_CARD, SCREEN } from './styles'

const ROW_TITLE_WIDTHS = ['7rem', '5.25rem', '8rem', '6rem', '7.5rem', '5rem']
const ROW_NOTE_WIDTHS = ['4rem', '3.25rem', '4.5rem', '3.5rem', '4.25rem', '3rem']
const ROW_AMOUNT_WIDTHS = ['4rem', '3.5rem', '3rem', '3.75rem', '4.25rem', '3.25rem']
const LEGEND_WIDTHS = ['6.875rem', '5rem', '8.125rem', '5.625rem', '4.375rem']
const STEP_MS = 80
const HOME_HERO_STEP = 2
const HOME_DEBT_STEP = 4

type BarProps = { width: string; height?: string; step?: number; className?: string }

function Bar({ width, height = '0.75rem', step = 0, className = 'rounded-full' }: BarProps) {
  const style = { width, height, '--sheen-delay': `${step * STEP_MS}ms` } as CSSProperties
  return <span className={cn('sheen block flex-none', className)} style={style} />
}

function SkeletonRow({ index }: { index: number }) {
  return (
    <span className="flex min-h-14 items-center gap-3 pr-3 pl-2">
      <Bar width="2.375rem" height="2.375rem" step={index} className="rounded-xl" />
      <span className="flex flex-1 flex-col gap-2">
        <Bar width={ROW_TITLE_WIDTHS[index]} step={index} />
        <Bar width={ROW_NOTE_WIDTHS[index]} height="0.5625rem" step={index} />
      </span>
      <Bar width={ROW_AMOUNT_WIDTHS[index]} step={index} />
    </span>
  )
}

export function SkeletonRows({ count, label = strings.loading }: { count: number; label?: string }) {
  return (
    <div className="glass skeleton-appear flex flex-col divide-y divide-line rounded-card p-1" aria-busy="true" aria-label={label}>
      {ROW_TITLE_WIDTHS.slice(0, count).map((width, index) => <SkeletonRow key={width} index={index} />)}
    </div>
  )
}

function CarouselCard({ main, step }: { main: boolean; step: number }) {
  const size = main ? 'h-25 w-50' : 'mt-1.25 h-22.5 w-45'
  return (
    <span className={cn('glass flex flex-none flex-col justify-between rounded-[1.375rem] p-3.5', size)}>
      <Bar width="4.5rem" height="0.6875rem" step={step} />
      <Bar width={main ? '8.5rem' : '6rem'} height="1.375rem" step={step} />
    </span>
  )
}

function HomeBody() {
  return (
    <>
      <div className="-mx-gutter flex gap-2.5 overflow-hidden px-gutter">
        <CarouselCard main step={0} />
        <CarouselCard main={false} step={1} />
      </div>
      <section className="glass flex h-61 flex-col gap-3 rounded-[1.75rem] p-5.5">
        <Bar width="4.5rem" step={HOME_HERO_STEP} />
        <Bar width="10rem" height="2.25rem" step={HOME_HERO_STEP} className="rounded-xl" />
        <Bar width="100%" height="0.5rem" step={HOME_HERO_STEP + 1} className="mt-auto rounded-full" />
        <span className="flex gap-10">
          <Bar width="5rem" height="1.25rem" step={HOME_HERO_STEP + 1} />
          <Bar width="5rem" height="1.25rem" step={HOME_HERO_STEP + 1} />
        </span>
      </section>
      <span className="glass flex h-15 items-center gap-3 rounded-[1.875rem] px-3">
        <Bar width="2.25rem" height="2.25rem" step={HOME_DEBT_STEP} className="rounded-xl" />
        <Bar width="6rem" step={HOME_DEBT_STEP} />
      </span>
    </>
  )
}

export function HomeSkeleton() {
  return (
    <div className="skeleton-appear flex flex-col gap-4" aria-busy="true" aria-label={strings.loading}>
      <HomeBody />
    </div>
  )
}

export function BootSkeleton() {
  return (
    <main className={SCREEN} data-screen aria-busy="true" aria-label={strings.loading}>
      <div className="skeleton-appear flex flex-col gap-4">
        <span className="flex gap-2">
          <span className="glass h-touch w-28 rounded-pill" />
          <span className="glass h-touch flex-1 rounded-pill" />
          <span className="glass size-touch rounded-full" />
        </span>
        <HomeBody />
      </div>
      <div className={TAB_DOCK} aria-hidden="true">
        <div className={TAB_BAR} />
      </div>
    </main>
  )
}

export function ReportSkeleton() {
  return (
    <div className="skeleton-appear flex flex-col gap-3.5" aria-busy="true" aria-label={strings.reportLoading}>
      <div className={RING_CARD}>
        <span className="sheen mask-ring size-44 rounded-full" />
      </div>
      <div className="glass flex flex-col divide-y divide-line rounded-card px-3 py-1">
        {LEGEND_WIDTHS.map((width, index) => (
          <span key={width} className="flex min-h-12 items-center gap-3">
            <Bar width="0.75rem" height="0.75rem" step={index} />
            <Bar width={width} step={index} />
            <Bar width="5rem" step={index} className="ml-auto rounded-full" />
          </span>
        ))}
      </div>
    </div>
  )
}
