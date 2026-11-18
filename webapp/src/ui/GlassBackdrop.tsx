import { useEffect, useRef } from 'react'
import { cn } from './cn'

const BACKDROP = 'pointer-events-none fixed inset-0 -z-1 overflow-hidden data-busy:*:[animation-play-state:paused]'
const BLOB = 'absolute aspect-square rounded-full opacity-(--blob-opacity) blur-[48px] will-change-transform'
const BLOBS = [
  cn(BLOB, 'top-12 -left-[15%] w-[70%] animate-[glass-float-1_12s_ease-in-out_infinite] bg-(--blob-1)'),
  cn(BLOB, 'top-32 -right-[20%] w-[62%] animate-[glass-float-2_15s_ease-in-out_infinite] bg-(--blob-2)'),
  cn(BLOB, 'top-104 left-1/4 w-[52%] animate-[glass-float-3_13s_ease-in-out_infinite] bg-(--blob-3) opacity-[calc(var(--blob-opacity)*0.7)]'),
]

const RESUME_AFTER_MS = 400
const BUSY_ATTRIBUTE = 'data-busy'
const BUSY_EVENTS = ['scroll', 'touchstart', 'touchmove', 'pointerdown'] as const
const LISTENER = { passive: true, capture: true } as const

export function GlassBackdrop() {
  const backdrop = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let resume: ReturnType<typeof setTimeout> | undefined
    const hold = () => {
      backdrop.current?.setAttribute(BUSY_ATTRIBUTE, '')
      clearTimeout(resume)
      resume = setTimeout(() => backdrop.current?.removeAttribute(BUSY_ATTRIBUTE), RESUME_AFTER_MS)
    }
    BUSY_EVENTS.forEach((name) => window.addEventListener(name, hold, LISTENER))
    return () => {
      clearTimeout(resume)
      BUSY_EVENTS.forEach((name) => window.removeEventListener(name, hold, LISTENER))
    }
  }, [])

  return (
    <div ref={backdrop} className={BACKDROP} aria-hidden="true">
      {BLOBS.map((blob) => <span key={blob} className={blob} />)}
    </div>
  )
}
