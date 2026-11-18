import { useEffect, useRef } from 'react'

const BACKDROP_BLOBS = 3
const RESUME_AFTER_MS = 400
const BUSY_CLASS = 'busy'
const BUSY_EVENTS = ['scroll', 'touchstart', 'touchmove', 'pointerdown'] as const
const LISTENER = { passive: true, capture: true } as const

export function GlassBackdrop() {
  const backdrop = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let resume: ReturnType<typeof setTimeout> | undefined
    const hold = () => {
      backdrop.current?.classList.add(BUSY_CLASS)
      clearTimeout(resume)
      resume = setTimeout(() => backdrop.current?.classList.remove(BUSY_CLASS), RESUME_AFTER_MS)
    }
    BUSY_EVENTS.forEach((name) => window.addEventListener(name, hold, LISTENER))
    return () => {
      clearTimeout(resume)
      BUSY_EVENTS.forEach((name) => window.removeEventListener(name, hold, LISTENER))
    }
  }, [])

  return (
    <div ref={backdrop} className="glass-backdrop" aria-hidden="true">
      {Array.from({ length: BACKDROP_BLOBS }, (_, index) => <span key={index} />)}
    </div>
  )
}
