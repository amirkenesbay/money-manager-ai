import { strings } from '../strings'
import { cn } from '../ui/cn'

const DOT = 'h-2 w-2 rounded-full bg-line [transition:width_0.55s_var(--liquid-settle),background-color_0.3s] motion-reduce:transition-none'
const DOT_CURRENT = 'w-7 bg-accent'
const DOT_DONE = 'bg-[color-mix(in_srgb,var(--accent)_50%,transparent)]'

export function StepDots({ count, current }: { count: number; current: number }) {
  return (
    <span className="flex flex-1 justify-center gap-1.75" role="img" aria-label={count > 1 ? strings.welcomeStep(current + 1, count) : undefined}>
      {count > 1 && Array.from({ length: count }, (_, index) => (
        <i key={index} className={cn(DOT, index === current && DOT_CURRENT, index < current && DOT_DONE)} />
      ))}
    </span>
  )
}
