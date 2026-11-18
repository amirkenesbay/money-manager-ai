import { flushSync } from 'react-dom'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const LOW_PERFORMANCE_AGENT = /Telegram-Android\/.*;\s*LOW\)$/

export const SNAPPY_SPRING = { type: 'spring', stiffness: 420, damping: 38 } as const

export const ROW_MOTION = {
  layout: true,
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, height: 0 },
  transition: SNAPPY_SPRING,
} as const

export type Motion = 'forward' | 'back' | 'fade' | 'dismiss'

export function prefersLessMotion(): boolean {
  if (window.matchMedia?.(REDUCED_MOTION_QUERY).matches) return true
  return LOW_PERFORMANCE_AGENT.test(navigator.userAgent)
}

export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersLessMotion() ? 'auto' : 'smooth' })
}

export function withMotion(motion: Motion, update: () => void): void {
  if (!document.startViewTransition || prefersLessMotion()) {
    update()
    return
  }
  const root = document.documentElement
  root.dataset.motion = motion
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready.catch(() => undefined)
  void transition.finished.finally(() => {
    if (root.dataset.motion === motion) delete root.dataset.motion
  })
}
