import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react'

const DRAG_CLOSE_SHARE = 0.25
const DRAG_CLOSE_VELOCITY_PX_PER_MS = 0.5
const DRAG_START_PX = 4
const MIN_SAMPLE_MS = 1
const DRAGGING_ATTRIBUTE = 'data-dragging'

type Drag = { startY: number; lastY: number; lastTime: number; velocity: number }

function createSheetDrag(getContainer: () => HTMLElement | null, onRelease: (shouldClose: boolean) => void) {
  let drag: Drag | null = null

  const begin = (y: number) => {
    drag = { startY: y, lastY: y, lastTime: performance.now(), velocity: 0 }
    getContainer()?.setAttribute(DRAGGING_ATTRIBUTE, '')
  }

  const move = (y: number) => {
    const node = getContainer()
    if (!drag || !node) return
    const now = performance.now()
    drag.velocity = (y - drag.lastY) / Math.max(now - drag.lastTime, MIN_SAMPLE_MS)
    drag.lastY = y
    drag.lastTime = now
    node.style.transform = `translateY(${Math.max(y - drag.startY, 0)}px)`
  }

  const end = () => {
    const finished = drag
    const node = getContainer()
    drag = null
    if (!finished || !node) return
    node.removeAttribute(DRAGGING_ATTRIBUTE)
    node.style.transform = ''
    const distance = Math.max(finished.lastY - finished.startY, 0)
    onRelease(distance > DRAG_CLOSE_SHARE * node.offsetHeight || finished.velocity > DRAG_CLOSE_VELOCITY_PX_PER_MS)
  }

  return { isDragging: () => drag !== null, begin, move, end }
}

export function useSheetDrag(container: RefObject<HTMLElement | null>, scroller: RefObject<HTMLElement | null>, onRelease: (shouldClose: boolean) => void) {
  const release = useRef(onRelease)
  const [sheetDrag] = useState(() => createSheetDrag(() => container.current, (shouldClose) => release.current(shouldClose)))

  useEffect(() => {
    release.current = onRelease
  })

  useEffect(() => {
    const node = scroller.current
    if (!node) return undefined
    let pendingY: number | null = null
    const start = (event: TouchEvent) => {
      pendingY = node.scrollTop <= 0 ? event.touches[0].clientY : null
    }
    const track = (event: TouchEvent) => {
      const y = event.touches[0].clientY
      if (!sheetDrag.isDragging() && pendingY !== null && node.scrollTop <= 0 && y - pendingY > DRAG_START_PX) sheetDrag.begin(pendingY)
      if (!sheetDrag.isDragging()) return
      event.preventDefault()
      sheetDrag.move(y)
    }
    const finish = () => {
      pendingY = null
      sheetDrag.end()
    }
    node.addEventListener('touchstart', start, { passive: true })
    node.addEventListener('touchmove', track, { passive: false })
    node.addEventListener('touchend', finish)
    node.addEventListener('touchcancel', finish)
    return () => {
      node.removeEventListener('touchstart', start)
      node.removeEventListener('touchmove', track)
      node.removeEventListener('touchend', finish)
      node.removeEventListener('touchcancel', finish)
    }
  }, [scroller, sheetDrag])

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      sheetDrag.begin(event.clientY)
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => sheetDrag.move(event.clientY),
    onPointerUp: sheetDrag.end,
    onPointerCancel: sheetDrag.end,
  }
}
