import { useId } from 'react'
import { motion } from 'motion/react'
import { selectionTick } from '../telegram/haptics'
import { cn } from './cn'
import { LIQUID_SPRING, useLiquidKick } from './liquid'

type SegmentedVariant = 'segmented' | 'choices'

const GROUP: Record<SegmentedVariant, string> = {
  segmented: 'relative grid min-h-12 auto-cols-[minmax(0,1fr)] grid-flow-col gap-1.5 rounded-pill p-[0.3125rem] shadow-glass-well',
  choices: 'flex flex-wrap gap-2',
}

const OPTION: Record<SegmentedVariant, string> = {
  segmented: 'relative min-h-[2.375rem] rounded-pill border-0 bg-transparent px-1.5 py-px text-sm font-action text-muted [transition:color_var(--appear)] aria-checked:text-text',
  choices: 'min-h-touch rounded-pill border-0 bg-glass px-3.5 py-px text-xs font-label shadow-glass-sm backdrop-glass [transition:box-shadow_var(--press),color_var(--press)] aria-checked:text-accent aria-checked:shadow-glass-well',
}

const THUMB = 'absolute inset-0 rounded-pill bg-glass shadow-glass-sm backdrop-glass'

export function Segmented<T>({ label, options, value, optionKey, optionLabel, onChange, variant = 'segmented' }: {
  label: string
  variant?: SegmentedVariant
  options: T[]
  value: T
  optionKey: (option: T) => string
  optionLabel: (option: T) => string
  onChange: (option: T) => void
}) {
  const thumbId = useId()
  const sliding = variant === 'segmented'
  const kick = useLiquidKick(value)
  return (
    <div className={GROUP[variant]} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={optionKey(option)} type="button" role="radio" className={OPTION[variant]} aria-checked={option === value} onClick={() => { selectionTick(); onChange(option) }}>
          {sliding && option === value && <motion.span layoutId={thumbId} className={cn(THUMB, kick)} transition={LIQUID_SPRING} aria-hidden="true" />}
          <span className="relative">{optionLabel(option)}</span>
        </button>
      ))}
    </div>
  )
}
