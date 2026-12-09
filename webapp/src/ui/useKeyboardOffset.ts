import { useEffect, useState } from 'react'
import { isMobileTelegram } from '../telegram/telegramEnv'

const KEYBOARD_MIN_PX = 120
const LAYOUT_PROBE = 'position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none'

export function keyboardOverlap(layoutBottom: number, visibleTop: number, visibleHeight: number): number {
  const overlap = Math.round(layoutBottom - visibleTop - visibleHeight)
  return overlap < KEYBOARD_MIN_PX ? 0 : overlap
}

export function useKeyboardOffset(): number {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const visualViewport = window.visualViewport
    if (!visualViewport || isMobileTelegram()) return undefined
    const layout = document.createElement('div')
    layout.setAttribute('aria-hidden', 'true')
    layout.style.cssText = LAYOUT_PROBE
    document.body.appendChild(layout)
    let frame = 0
    const measure = () => setOffset(keyboardOverlap(layout.getBoundingClientRect().bottom, visualViewport.offsetTop, visualViewport.height))
    const update = () => {
      measure()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    visualViewport.addEventListener('resize', update)
    visualViewport.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    const layoutResize = new ResizeObserver(update)
    layoutResize.observe(layout)
    return () => {
      cancelAnimationFrame(frame)
      layoutResize.disconnect()
      visualViewport.removeEventListener('resize', update)
      visualViewport.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      layout.remove()
    }
  }, [])

  return offset
}
