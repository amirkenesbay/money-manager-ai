import { type ReactNode, useRef } from 'react'
import { type DragControls, motion, type PanInfo, useMotionValue, useTransform } from 'motion/react'
import { LIQUID_SPRING } from './liquid'

const OPEN_PX = 56
const OPEN_VELOCITY = 300
const ELASTIC = 0.08
const ACTION_PX = 82
const EDGE_PX = 4

export interface SwipeAction {
  label: string
  icon: ReactNode
  tone?: 'main' | 'danger'
  onClick: () => void
}

export function SwipeReveal({ actions, controls, open, onOpenChange, children }: {
  actions: SwipeAction[]
  controls: DragControls
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  const width = actions.length * ACTION_PX + EDGE_PX
  const moved = useRef(false)
  const x = useMotionValue(0)
  const shown = useTransform(x, [-width, -EDGE_PX, 0], [1, 0, 0])
  const settle = (_: unknown, info: PanInfo) => onOpenChange(info.offset.x < -OPEN_PX || info.velocity.x < -OPEN_VELOCITY)
  return (
    <>
      <motion.span className="swipe-acts" aria-hidden={!open} style={{ opacity: shown }}>
        {actions.map((action) => (
          <button key={action.label} type="button" className={`swipe-act pressable ${action.tone ?? ''}`} tabIndex={open ? 0 : -1}
            onClick={() => { onOpenChange(false); action.onClick() }}>
            {action.icon}{action.label}
          </button>
        ))}
      </motion.span>
      <motion.div
        className="swipe-face"
        drag="x"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={ELASTIC}
        animate={{ x: open ? -width : 0 }}
        transition={LIQUID_SPRING}
        style={{ x }}
        onPointerDown={(event) => controls.start(event)}
        onDragStart={() => { moved.current = true }}
        onDragEnd={settle}
        onClickCapture={(event) => {
          if (moved.current) {
            moved.current = false
            event.stopPropagation()
            return
          }
          if (!open) return
          event.stopPropagation()
          onOpenChange(false)
        }}
      >
        {children}
      </motion.div>
    </>
  )
}
