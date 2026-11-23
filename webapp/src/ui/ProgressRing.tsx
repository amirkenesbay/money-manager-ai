import type { ReactNode } from 'react'
import { cn } from './cn'

export function ProgressRing({ share, size, stroke, radius = (size - stroke) / 2, strokeClassName, trackClassName, className, children }: {
  share: number
  size: number
  stroke: number
  radius?: number
  strokeClassName: string
  trackClassName: string
  className?: string
  children?: ReactNode
}) {
  const length = 2 * Math.PI * radius
  const center = size / 2
  const filled = Math.min(1, Math.max(0, share)) * length
  return (
    <span className={cn('relative grid flex-none place-items-center', className)} style={{ width: size, height: size }}>
      <svg className="absolute inset-0 -rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={center} cy={center} r={radius} fill="none" strokeWidth={stroke} className={trackClassName} />
        <circle cx={center} cy={center} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${filled} ${length}`} className={cn('[transition:stroke-dasharray_0.6s_var(--liquid-settle)] motion-reduce:transition-none', strokeClassName)} />
      </svg>
      {children}
    </span>
  )
}
