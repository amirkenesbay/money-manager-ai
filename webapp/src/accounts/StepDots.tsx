import { motion } from 'motion/react'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { LIQUID_SPRING } from '../ui/liquid'

const DOT_PX = 8
const CURRENT_DOT_PX = 28

export function StepDots({ count, current }: { count: number; current: number }) {
  return (
    <span className="flex flex-1 justify-center gap-[7px]" role="img" aria-label={strings.accountStep(current + 1, count)}>
      {Array.from({ length: count }, (_, index) => (
        <motion.i key={index} className={cn('block h-2 rounded-full bg-line', index < current && 'bg-accent/50', index === current && 'bg-accent')}
          animate={{ width: index === current ? CURRENT_DOT_PX : DOT_PX }} initial={false} transition={LIQUID_SPRING} />
      ))}
    </span>
  )
}
