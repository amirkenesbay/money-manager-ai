import { useId } from 'react'
import { motion } from 'motion/react'
import { cn } from './cn'
import { LIQUID_SPRING, useLiquidKick } from './liquid'
import { selectionTick } from '../telegram/haptics'

const TRACK = 'group inline-flex h-8 w-14 shrink-0 items-center rounded-pill border-0 bg-(--switch-off) p-1 shadow-glass-well backdrop-glass [transition:background_var(--press)] aria-checked:justify-end aria-checked:bg-accent disabled:opacity-60'
const KNOB = 'size-6 rounded-pill bg-glass shadow-glass-sm backdrop-glass group-aria-checked:bg-on-accent group-[:active:not(:disabled)]:w-[1.9rem]'

export function Switch({ checked, label, disabled = false, onChange }: {
  checked: boolean
  label: string
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  const knobId = useId()
  const kick = useLiquidKick(checked)
  return (
    <button type="button" role="switch" className={TRACK} aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => { selectionTick(); onChange(!checked) }}>
      <motion.span key={String(checked)} layoutId={knobId} transition={LIQUID_SPRING} className={cn(KNOB, kick)} aria-hidden="true" />
    </button>
  )
}
