import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '../ui/cn'
import { LIQUID_SPRING } from '../ui/liquid'

const PERCENT = 100
const FILL_STAGGER_S = 0.12
const SEGMENT = "relative block h-full origin-left after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:rounded-[inherit] after:bg-[linear-gradient(rgba(255,255,255,0.45),transparent)] after:content-['']"

export interface Segment {
  key: string
  share: number
  color: string
  opacity?: number
}

export function SplitBar({ segments, className, segmentClassName, children }: { segments: Segment[]; className?: string; segmentClassName?: string; children?: ReactNode }) {
  return (
    <div className={cn('relative flex gap-0.5 overflow-hidden', className)} aria-hidden="true">
      {segments.map((segment, index) => {
        const width = `${segment.share * PERCENT}%`
        return (
          <motion.i key={segment.key} className={cn(SEGMENT, segmentClassName)} style={{ background: segment.color, opacity: segment.opacity }}
            initial={{ scaleX: 0, width }} animate={{ scaleX: 1, width }} transition={{ ...LIQUID_SPRING, delay: index * FILL_STAGGER_S }} />
        )
      })}
      {children}
    </div>
  )
}
