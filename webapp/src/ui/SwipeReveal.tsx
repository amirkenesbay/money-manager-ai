import { type CSSProperties, type PointerEvent, type ReactNode, useRef, useState } from 'react'
import { type DragControls, motion, type PanInfo, useMotionValue, useMotionValueEvent, useTransform } from 'motion/react'
import { selectionTick } from '../telegram/haptics'
import { LIQUID_SPRING } from './liquid'
import { cn } from './cn'
import { isFullSwipe, revealOutcome } from './revealOutcome'
import { SWIPE_FACE } from './styles'

const ELASTIC = 0.08
const FULL_ELASTIC = { left: 0.55, right: ELASTIC, top: 0, bottom: 0 }
const ACTION_PX = 82
const PILL_ACTION_PX = 76
const EDGE_PX = 4
const HOLD_MS = 450
const HOLD_SLOP_PX = 8

type SwipeActionTone = 'main' | 'danger'

const ACTIONS = 'group/reveal absolute flex'
const ACTIONS_INSET = 'inset-y-1 right-1 gap-1'
const ACTIONS_PILL = 'inset-y-0 right-0 gap-2'
const ACTION = 'pressable flex w-[78px] flex-col items-center justify-center gap-0.5 rounded-[14px] border-0 bg-glass-strong text-xs font-action text-text'
const ACTION_PILL = 'w-[76px] rounded-[20px] bg-(--glass-sheet)'
const ACTION_TONES: Record<SwipeActionTone, string> = {
  main: 'bg-glass-accent text-on-glass-accent',
  danger: 'bg-negative text-white',
}
const ACTION_STRETCH = "relative isolate bg-transparent text-on-negative before:absolute before:inset-0 before:-z-1 before:origin-right before:rounded-[inherit] before:bg-negative before:transition-transform before:duration-200 before:content-[''] group-data-stretched/reveal:before:[transform:scaleX(var(--stretch))] motion-reduce:before:transition-none"
const FACE_OPAQUE = 'data-displaced:bg-(--glass-sheet)'

export interface SwipeAction {
  label: string
  icon: ReactNode
  tone?: SwipeActionTone
  onClick: () => void
}

export function SwipeReveal({ actions, controls, open, onOpenChange, onFullSwipe, onLongPress, pill = false, className, children }: {
  actions: SwipeAction[]
  controls: DragControls
  open: boolean
  onOpenChange: (open: boolean) => void
  onFullSwipe?: () => void
  onLongPress?: (rect: DOMRect) => void
  pill?: boolean
  className?: string
  children: ReactNode
}) {
  const actionPx = pill ? PILL_ACTION_PX : ACTION_PX
  const width = actions.length * ACTION_PX + EDGE_PX
  const suppressClick = useRef(false)
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const origin = useRef({ x: 0, y: 0 })
  const rowWidth = useRef(0)
  const x = useMotionValue(0)
  const [displaced, setDisplaced] = useState(false)
  const [stretched, setStretched] = useState(false)
  const shown = useTransform(x, [-width, -EDGE_PX, 0], [1, 0, 0])
  useMotionValueEvent(x, 'change', (value) => setDisplaced(value !== 0))

  const press = (event: PointerEvent<HTMLDivElement>) => {
    controls.start(event)
    suppressClick.current = false
    rowWidth.current = event.currentTarget.offsetWidth
    if (!onLongPress) return
    origin.current = { x: event.clientX, y: event.clientY }
    const face = event.currentTarget
    clearTimeout(hold.current)
    hold.current = setTimeout(() => {
      suppressClick.current = true
      controls.cancel()
      onLongPress(face.getBoundingClientRect())
    }, HOLD_MS)
  }

  const stretches = (action: SwipeAction) => onFullSwipe !== undefined && action.tone === 'danger'
  const stretchStyle = { '--stretch': (actions.length * ACTION_PX) / actionPx } as CSSProperties
  const startOf = () => (open ? -width : 0)

  const track = (_: unknown, info: PanInfo) => {
    if (!onFullSwipe) return
    const past = isFullSwipe(startOf() + info.offset.x, rowWidth.current)
    if (past !== stretched) selectionTick()
    setStretched(past)
  }

  const settle = (_: unknown, info: PanInfo) => {
    setStretched(false)
    const outcome = revealOutcome({ origin: startOf(), offset: info.offset.x, velocity: info.velocity.x, openWidth: width, rowWidth: rowWidth.current, fullSwipe: onFullSwipe !== undefined })
    if (outcome === 'full') onFullSwipe?.()
    else onOpenChange(outcome === 'open')
  }

  return (
    <>
      <motion.span className={cn(ACTIONS, pill ? ACTIONS_PILL : ACTIONS_INSET)} aria-hidden={!open} data-stretched={stretched || undefined}
        style={{ opacity: shown }}>
        {actions.map((action) => (
          <button key={action.label} type="button" className={cn(ACTION, pill && ACTION_PILL, action.tone && ACTION_TONES[action.tone], stretches(action) && ACTION_STRETCH)} tabIndex={open ? 0 : -1} style={stretches(action) ? stretchStyle : undefined}
            onClick={() => { onOpenChange(false); action.onClick() }}>
            {action.icon}{action.label}
          </button>
        ))}
      </motion.span>
      <motion.div
        className={cn(SWIPE_FACE, onFullSwipe && FACE_OPAQUE, className)}
        data-slot="swipe-face"
        data-displaced={displaced || undefined}
        drag="x"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={onFullSwipe ? FULL_ELASTIC : ELASTIC}
        animate={{ x: open ? -width : 0 }}
        transition={LIQUID_SPRING}
        style={{ x }}
        onPointerDown={press}
        onPointerMove={(event) => {
          if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > HOLD_SLOP_PX) clearTimeout(hold.current)
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
        onDragStart={() => { clearTimeout(hold.current); suppressClick.current = true }}
        onDrag={track}
        onDragEnd={settle}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            suppressClick.current = false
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
