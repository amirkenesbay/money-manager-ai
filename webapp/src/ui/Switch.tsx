import { cn } from './cn'
import { useLiquidKick } from './liquid'
import { selectionTick } from '../telegram/haptics'

const TRACK = 'group inline-flex h-8 w-14 shrink-0 items-center rounded-pill border-0 bg-(--switch-off) p-1 shadow-glass-well [transition:background_var(--press)] aria-checked:bg-accent disabled:opacity-60'
const KNOB = 'size-6 origin-left rounded-pill bg-glass shadow-glass-sm [transition:transform_var(--liquid-time)_var(--liquid-settle),background_var(--press)] group-aria-checked:origin-right group-aria-checked:bg-on-accent group-aria-checked:[transform:translateX(1.5rem)] group-[:active:not(:disabled)]:[scale:1.27_1]'

export function Switch({ checked, label, disabled = false, onChange }: {
  checked: boolean
  label: string
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  const kick = useLiquidKick(checked)
  return (
    <button type="button" role="switch" className={TRACK} aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => { selectionTick(); onChange(!checked) }}>
      <span className={cn(KNOB, kick)} aria-hidden="true" />
    </button>
  )
}
