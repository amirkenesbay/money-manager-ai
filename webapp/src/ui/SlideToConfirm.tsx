import { useRef, useState } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue } from 'motion/react'
import { notifyOutcome } from '../telegram/haptics'
import { TrashIcon } from './icons'
import { LIQUID_SPRING } from './liquid'

const CONFIRM_RATIO = 0.85
const KEYBOARD_ACTIVATION = 0

export function SlideToConfirm({ label, disabled, onConfirm }: { label: string; disabled: boolean; onConfirm: () => void }) {
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLButtonElement>(null)
  const x = useMotionValue(0)
  const fill = useMotionTemplate`calc(${x}px + var(--slide-thumb))`
  const [dragging, setDragging] = useState(false)

  const maxOffset = () => (track.current?.clientWidth ?? 0) - (thumb.current?.offsetWidth ?? 0)

  const release = () => {
    setDragging(false)
    const max = maxOffset()
    if (max > 0 && x.get() >= max * CONFIRM_RATIO) {
      void animate(x, max, LIQUID_SPRING)
      notifyOutcome('warning')
      onConfirm()
      return
    }
    void animate(x, 0, LIQUID_SPRING)
  }

  return (
    <div ref={track} className={`slide-confirm ${dragging ? 'dragging' : ''}`} aria-disabled={disabled}>
      <motion.span className="slide-confirm-fill" style={{ width: fill }} aria-hidden="true" />
      <span className="slide-confirm-label" aria-hidden="true">{label} »</span>
      <motion.button
        ref={thumb}
        type="button"
        className="slide-confirm-thumb"
        aria-label={label}
        disabled={disabled}
        style={{ x }}
        drag={disabled ? false : 'x'}
        dragConstraints={track}
        dragElastic={0}
        dragMomentum={false}
        onDragStart={() => setDragging(true)}
        onDragEnd={release}
        onClick={(event) => event.detail === KEYBOARD_ACTIVATION && onConfirm()}
      >
        <TrashIcon />
      </motion.button>
    </div>
  )
}
