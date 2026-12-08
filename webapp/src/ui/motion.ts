import { flushSync } from 'react-dom'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const LOW_PERFORMANCE_AGENT = /Telegram-Android\/.*;\s*LOW\)$/
const APP_HIDDEN_ATTRIBUTE = 'data-app-hidden'
const SCREEN_SELECTOR = '[data-screen]'
const DEFAULT_SCREEN_MS = 260
const DEFAULT_SCREEN_EASING = 'ease-out'
const SCREEN_EASE_TOKEN = '--screen-ease'
const SLIDE_FROM_RIGHT = '30%'
const SLIDE_FROM_LEFT = '-15%'

type Entrance = { keyframes: Keyframe[]; durationToken: string }

const slideIn = (offset: string): Entrance => ({
  keyframes: [{ opacity: 0, transform: `translateX(${offset})` }, { opacity: 1, transform: 'none' }],
  durationToken: '--screen-duration',
})

const ENTRANCES: Record<Motion, Entrance | null> = {
  forward: slideIn(SLIDE_FROM_RIGHT),
  back: slideIn(SLIDE_FROM_LEFT),
  fade: { keyframes: [{ opacity: 0 }, { opacity: 1 }], durationToken: '--fade-duration' },
  dismiss: null,
}

export const SNAPPY_SPRING = { type: 'spring', stiffness: 420, damping: 38 } as const

export const ROW_MOTION = {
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

export function pauseAnimationsWhenHidden(): void {
  const mark = () => document.documentElement.toggleAttribute(APP_HIDDEN_ATTRIBUTE, document.hidden)
  document.addEventListener('visibilitychange', mark)
  mark()
}

export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersLessMotion() ? 'auto' : 'smooth' })
}

export function withMotion(motion: Motion, update: () => void): void {
  const entrance = ENTRANCES[motion]
  if (!entrance || prefersLessMotion()) {
    update()
    return
  }
  flushSync(update)
  const screen = document.querySelector(SCREEN_SELECTOR)
  if (!screen) return
  const timing = { duration: Number.parseFloat(cssToken(entrance.durationToken)) || DEFAULT_SCREEN_MS, easing: cssToken(SCREEN_EASE_TOKEN) || DEFAULT_SCREEN_EASING }
  enteringElements(screen).forEach((element) => element.animate?.(entrance.keyframes, timing))
}

function enteringElements(container: Element): Element[] {
  return Array.from(container.children).flatMap((child) => {
    if (child instanceof HTMLElement && child.hidden) return []
    const { display, position } = getComputedStyle(child)
    if (display === 'none' || position === 'fixed') return []
    return display === 'contents' ? enteringElements(child) : [child]
  })
}

function cssToken(token: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim()
}
