import { useEffect, useState } from 'react'
import { prefersLessMotion } from './motion'
import { cn } from './cn'

const ORB = 'absolute top-1/2 left-1/2 -mt-[1.125rem] -ml-[1.125rem] size-9 animate-[thinking-orbit_2.4s_cubic-bezier(0.45,0,0.55,1)_infinite] rounded-full opacity-85 blur-[1px]'
const ORBS = [
  cn(ORB, 'bg-[radial-gradient(circle_at_35%_30%,var(--chart-1),var(--accent)_60%)]'),
  cn(ORB, 'bg-[radial-gradient(circle_at_35%_30%,var(--chart-3),var(--chart-2)_60%)] [animation-delay:-0.8s]'),
  cn(ORB, 'bg-[radial-gradient(circle_at_35%_30%,var(--chart-4),var(--chart-3)_60%)] [animation-delay:-1.6s]'),
]

const STAGE_MS = 1800

export function ThinkingDots({ stages }: { stages: string[] }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (stages.length < 2 || prefersLessMotion()) return undefined
    const timer = setInterval(() => setIndex((value) => Math.min(value + 1, stages.length - 1)), STAGE_MS)
    return () => clearInterval(timer)
  }, [stages.length])

  return (
    <div className="flex flex-col items-center gap-5">
      <span className="relative size-30 rounded-full shadow-glass" aria-hidden="true">{ORBS.map((orb) => <i key={orb} className={orb} />)}</span>
      <p key={index} className="m-0 animate-[appear_var(--appear)] text-muted" aria-live="polite">{stages[index]}</p>
    </div>
  )
}
