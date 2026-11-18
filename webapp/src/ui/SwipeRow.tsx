import { type MouseEvent, type ReactNode, useRef, useState } from 'react'
import { animate, motion, type PanInfo, useMotionValue, useMotionValueEvent } from 'motion/react'
import { holdImpact, selectionTick } from '../telegram/haptics'
import { LIQUID_SPRING } from './liquid'
import { pastAction, swipeOutcome } from './swipeOutcome'

const HOLD_MS = 450
const LEAVE_S = 0.22
const DRAG_ELASTIC = 0.9
const HOLD_SLOP_PX = 10

type Side = 'to-left' | 'to-right' | ''

export function SwipeRow({ children, leftLabel, rightLabel, onSwipeLeft, onSwipeRight, onLongPress }: {
  children: ReactNode
  leftLabel: string
  rightLabel: string
  onSwipeLeft: () => void
  onSwipeRight: () => void
  onLongPress: () => void
}) {
  const x = useMotionValue(0)
  const width = useRef(0)
  const crossed = useRef(false)
  const handled = useRef(false)
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const origin = useRef({ x: 0, y: 0 })
  const [side, setSide] = useState<Side>('')
  const [leaving, setLeaving] = useState(false)

  useMotionValueEvent(x, 'change', (value) => {
    setSide(value < 0 ? 'to-left' : value > 0 ? 'to-right' : '')
    const past = pastAction(value, width.current)
    if (past !== crossed.current) selectionTick()
    crossed.current = past
  })

  const press = (event: MouseEvent<HTMLDivElement>) => {
    handled.current = false
    origin.current = { x: event.clientX, y: event.clientY }
    width.current = event.currentTarget.offsetWidth
    clearTimeout(hold.current)
    hold.current = setTimeout(() => {
      handled.current = true
      holdImpact()
      onLongPress()
    }, HOLD_MS)
  }

  const release = (_: unknown, info: PanInfo) => {
    handled.current = true
    const outcome = swipeOutcome(info.offset.x, width.current)
    if (outcome === null) {
      void animate(x, 0, LIQUID_SPRING)
      return
    }
    if (outcome === 'right') {
      void animate(x, 0, LIQUID_SPRING)
      onSwipeRight()
      return
    }
    setLeaving(true)
    void animate(x, -width.current, { duration: LEAVE_S }).then(onSwipeLeft)
  }

  const swallowClick = (event: MouseEvent) => {
    if (!handled.current) return
    event.preventDefault()
    event.stopPropagation()
    handled.current = false
  }

  return (
    <div className={`swipe-row ${side} ${leaving ? 'leaving' : ''}`}>
      <span className="swipe-under" aria-hidden="true">
        <span className="swipe-right">{rightLabel}</span>
        <span className="swipe-left">{leftLabel}</span>
      </span>
      <motion.div
        className="swipe-face"
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragElastic={DRAG_ELASTIC}
        dragMomentum={false}
        onPointerDown={press}
        onPointerMove={(event) => {
          if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > HOLD_SLOP_PX) clearTimeout(hold.current)
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
        onDragStart={() => clearTimeout(hold.current)}
        onDragEnd={release}
        onClickCapture={swallowClick}
        onContextMenu={(event) => event.preventDefault()}
      >
        {children}
      </motion.div>
    </div>
  )
}
