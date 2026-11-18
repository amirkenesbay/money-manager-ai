import { useRef } from 'react'
import {
  type DropAnimation,
  KeyboardSensor,
  PointerSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  defaultDropAnimationSideEffects,
  useDndMonitor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { holdImpact } from '../telegram/haptics'

const HOLD_MS = 350
const TOLERANCE_PX = 8
const HANDLE_DISTANCE_PX = 4
const DROP_MS = 220
const CLICK_GUARD_MS = 120
const SOURCE_DIM = '0.35'

export const DND_MEASURING = { droppable: { strategy: MeasuringStrategy.Always } }

export const DROP_ANIMATION: DropAnimation = {
  duration: DROP_MS,
  easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.1)',
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: SOURCE_DIM } } }),
}

export function useHoldSensors() {
  const hold = { delay: HOLD_MS, tolerance: TOLERANCE_PX }
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: hold }),
    useSensor(TouchSensor, { activationConstraint: hold }),
  )
}

export function useHandleSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: HANDLE_DISTANCE_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

export const liftFeedback = () => holdImpact()

export function useDragClickGuard(onDragStart?: (activeId: string) => void) {
  const endedAt = useRef(0)
  useDndMonitor({
    onDragStart: ({ active }) => onDragStart?.(String(active.id)),
    onDragEnd: () => { endedAt.current = Date.now() },
    onDragCancel: () => { endedAt.current = Date.now() },
  })
  return () => Date.now() - endedAt.current < CLICK_GUARD_MS
}
