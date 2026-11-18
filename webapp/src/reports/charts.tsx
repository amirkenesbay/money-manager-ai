import type { ReactNode } from 'react'
import { percentOf } from '../percent'
import { chartColor } from './chartMath'
import { cn } from '../ui/cn'
import { RING_CARD, WELL } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'

const RADIUS = 64
const STROKE = 20
const VIEW_BOX = 168
const CENTER = VIEW_BOX / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SLICE_GAP = 2
const DIMMED_OPACITY = 0.35

export function RingChart({ values, label, selected, children }: {
  values: number[]
  label: string
  selected: number | null
  children: ReactNode
}) {
  return (
    <div className={RING_CARD}>
      <Donut values={values} label={label} selected={selected}>{children}</Donut>
    </div>
  )
}

function Donut({ values, label, selected, children }: { values: number[]; label: string; selected: number | null; children: ReactNode }) {
  const total = values.reduce((sum, value) => sum + value, 0) || 1
  const offsets = values.map((_, index) => values.slice(0, index).reduce((sum, value) => sum + (value / total) * CIRCUMFERENCE, 0))
  return (
    <div className="relative grid size-44 place-items-center">
      <svg className="size-full -rotate-90 [&_circle]:[transition:stroke-dasharray_var(--appear),opacity_var(--appear)]" viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} role="img" aria-label={label}>
        <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="var(--line)" strokeWidth={STROKE} />
        {values.map((value, index) => (
          <circle
            key={index}
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke={chartColor(index)}
            strokeWidth={STROKE}
            strokeDasharray={`${Math.max((value / total) * CIRCUMFERENCE - SLICE_GAP, 0)} ${CIRCUMFERENCE}`}
            strokeDashoffset={-offsets[index]}
            opacity={selected === null || selected === index ? 1 : DIMMED_OPACITY}
          />
        ))}
      </svg>
      <div className="absolute inset-9 flex flex-col items-center justify-center gap-0.5 text-center">{children}</div>
    </div>
  )
}

export function MonthBars({ label, bars }: { label: string; bars: { key: string; name: string; value: number; caption: string }[] }) {
  const max = Math.max(...bars.map((bar) => bar.value), 0)
  return (
    <div className={cn(WELL, 'h-[13.75rem] flex-row items-end justify-between px-3 pt-[1.125rem] pb-3.5')} role="img" aria-label={label}>
      {bars.map((bar, index) => {
        const last = index === bars.length - 1
        return (
          <span key={bar.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className={cn(AMOUNT, 'text-xs', last ? 'text-accent' : 'text-muted')}>{bar.caption}</span>
            <span className={cn('max-h-full min-h-1 w-7 rounded-[0.625rem] shadow-glass-sm [transition:height_var(--appear)]', last ? 'bg-accent' : 'bg-accent-soft')} style={{ height: `${percentOf(bar.value, max)}%` }} />
            <span className={CAPTION}>{bar.name}</span>
          </span>
        )
      })}
    </div>
  )
}
