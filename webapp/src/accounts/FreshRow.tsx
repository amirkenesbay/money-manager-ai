import type { ReactNode } from 'react'
import { motion, type Transition } from 'motion/react'

const BULGE_INITIAL = { scaleY: 0.2, opacity: 0 }
const BULGE_SHOWN = { scaleY: [0.2, 1.12, 1], opacity: 1 }
const BULGE_TRANSITION: Transition = { duration: 0.9, times: [0, 0.55, 1], ease: 'easeOut' }
const GLOW_FADE = { delay: 0.9, duration: 1.5 } as const
const GLOW = 'pointer-events-none absolute -inset-x-2 inset-y-1 -z-1 rounded-[18px] bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]'
const DROP = 'pointer-events-none absolute top-0 left-9 rounded-full bg-accent'
const DROP_START = { x: 0, y: 30, scale: 0.4, opacity: 0 }
const SPLASH = [
  { x: -26, y: -34, size: 9, delay: 0.05 },
  { x: 18, y: -44, size: 7, delay: 0.1 },
  { x: 44, y: -20, size: 9, delay: 0.08 },
  { x: -40, y: -8, size: 6, delay: 0.12 },
  { x: 6, y: -58, size: 5, delay: 0.15 },
]

export function FreshRow({ fresh, children }: { fresh: boolean; children: ReactNode }) {
  if (!fresh) return <>{children}</>
  return (
    <motion.div className="relative" initial={BULGE_INITIAL} animate={BULGE_SHOWN} transition={BULGE_TRANSITION}>
      <motion.span className={GLOW} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={GLOW_FADE} aria-hidden="true" />
      {SPLASH.map((drop) => (
        <motion.i key={drop.delay} className={DROP} style={{ width: drop.size, height: drop.size }} initial={DROP_START}
          animate={{ x: drop.x, y: drop.y, scale: 1, opacity: [0, 0.9, 0] }} transition={{ duration: 1, delay: drop.delay }} aria-hidden="true" />
      ))}
      {children}
    </motion.div>
  )
}
