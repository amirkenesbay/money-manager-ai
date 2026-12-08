import type { CSSProperties } from 'react'
import { selectionTick } from '../telegram/haptics'
import { cn } from './cn'
import { useLiquidKick } from './liquid'

type SegmentedVariant = 'segmented' | 'choices'

const GROUP: Record<SegmentedVariant, string> = {
  segmented: 'relative grid min-h-12 auto-cols-[minmax(0,1fr)] grid-flow-col gap-(--seg-gap) rounded-pill p-(--seg-pad) shadow-glass-well [--seg-gap:0.375rem] [--seg-pad:0.3125rem]',
  choices: 'flex flex-wrap gap-2',
}

const OPTION: Record<SegmentedVariant, string> = {
  segmented: 'relative min-h-[2.375rem] rounded-pill border-0 bg-transparent px-1.5 py-px text-sm font-action text-muted [transition:color_var(--appear)] aria-checked:text-text',
  choices: 'min-h-touch rounded-pill border-0 bg-glass px-3.5 py-px text-xs font-label shadow-glass-sm [transition:box-shadow_var(--press),color_var(--press)] aria-checked:text-accent aria-checked:shadow-glass-well',
}

const THUMB = 'pointer-events-none absolute inset-y-(--seg-pad) left-(--seg-pad) w-[calc((100%_-_2_*_var(--seg-pad)_-_(var(--count)_-_1)_*_var(--seg-gap))_/_var(--count))] rounded-pill bg-glass shadow-glass-sm [transform:translateX(calc(var(--index)_*_(100%_+_var(--seg-gap))))] [transition:transform_var(--liquid-time)_var(--liquid-settle)]'

export function Segmented<T>({ label, options, value, optionKey, optionLabel, onChange, variant = 'segmented' }: {
  label: string
  variant?: SegmentedVariant
  options: T[]
  value: T
  optionKey: (option: T) => string
  optionLabel: (option: T) => string
  onChange: (option: T) => void
}) {
  const index = options.indexOf(value)
  const sliding = variant === 'segmented' && index >= 0
  const kick = useLiquidKick(value)
  return (
    <div className={GROUP[variant]} role="radiogroup" aria-label={label}>
      {sliding && <span className={cn(THUMB, kick)} style={{ '--index': index, '--count': options.length } as CSSProperties} aria-hidden="true" />}
      {options.map((option) => (
        <button key={optionKey(option)} type="button" role="radio" className={OPTION[variant]} aria-checked={option === value} onClick={() => { selectionTick(); onChange(option) }}>
          <span className="relative">{optionLabel(option)}</span>
        </button>
      ))}
    </div>
  )
}
