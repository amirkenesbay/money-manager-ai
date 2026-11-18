import { useRef } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue } from 'motion/react'
import { notifyOutcome } from '../telegram/haptics'
import { TrashIcon } from './icons'
import { LIQUID_SPRING } from './liquid'

const TRACK = 'relative flex h-[calc(var(--slide-thumb)+0.5rem)] touch-none items-center overflow-hidden rounded-pill p-1 shadow-glass-well [--slide-thumb:3.25rem] aria-disabled:opacity-50'
const FILL = 'absolute inset-y-1 left-1 rounded-pill bg-[color-mix(in_srgb,var(--negative)_22%,transparent)]'
const LABEL = 'pointer-events-none absolute inset-0 grid place-items-center pl-(--slide-thumb) font-label text-negative'
const THUMB = 'relative grid size-(--slide-thumb) cursor-grab touch-none place-items-center rounded-full border-0 bg-negative text-on-negative shadow-glass-sm'

const CONFIRM_RATIO = 0.85
const KEYBOARD_ACTIVATION = 0

export function SlideToConfirm({ label, disabled, onConfirm }: { label: string; disabled: boolean; onConfirm: () => void }) {
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLButtonElement>(null)
  const x = useMotionValue(0)
  const fill = useMotionTemplate`calc(${x}px + var(--slide-thumb))`

  const maxOffset = () => (track.current?.clientWidth ?? 0) - (thumb.current?.offsetWidth ?? 0)

  const release = () => {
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
    <div ref={track} className={TRACK} aria-disabled={disabled}>
      <motion.span className={FILL} style={{ width: fill }} aria-hidden="true" />
      <span className={LABEL} aria-hidden="true">{label} »</span>
      <motion.button
        ref={thumb}
        type="button"
        className={THUMB}
        aria-label={label}
        disabled={disabled}
        style={{ x }}
        drag={disabled ? false : 'x'}
        dragConstraints={track}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={release}
        onClick={(event) => event.detail === KEYBOARD_ACTIVATION && onConfirm()}
      >
        <TrashIcon />
      </motion.button>
    </div>
  )
}
