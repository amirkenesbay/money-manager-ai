import { motion } from 'motion/react'
import { LIQUID_SPRING } from './liquid'

const OUTLINE = 'liquid-kick-a pointer-events-none absolute inset-0 rounded-[inherit] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] shadow-[inset_0_0_0_2px_var(--accent),inset_0_1px_0_var(--glass-rim),0_14px_30px_var(--glass-accent-glow)]'

export function SelectionOutline({ layoutId }: { layoutId: string }) {
  return <motion.span layoutId={layoutId} className={OUTLINE} transition={LIQUID_SPRING} aria-hidden="true" />
}
