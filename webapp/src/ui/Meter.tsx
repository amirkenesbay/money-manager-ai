import { FULL_PERCENT } from '../percent'

const FILL = 'block h-full origin-left animate-[meter-fill_0.9s_cubic-bezier(0.2,0.9,0.3,1)_both] rounded-[0.25rem] [transition:transform_var(--appear)]'

export function Meter({ percent, color = 'var(--accent)' }: { percent: number; color?: string }) {
  return (
    <span className="block h-3 rounded-[0.375rem] p-0.5 shadow-glass-well" aria-hidden="true">
      <span className={FILL} style={{ transform: `scaleX(${Math.min(percent, FULL_PERCENT) / FULL_PERCENT})`, background: color }} />
    </span>
  )
}
