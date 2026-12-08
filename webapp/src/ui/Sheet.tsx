import { type ReactNode, type TransitionEvent, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { strings } from '../strings'
import { prefersLessMotion } from './motion'
import { playHaptic } from '../telegram/haptics'
import { useKeyboardOffset } from './useKeyboardOffset'
import { useSheetDrag } from './useSheetDrag'

const ESCAPE = 'Escape'
const KEYBOARD_SETTLE_MS = 350
const CLOSE_FALLBACK_MS = 700
const SLIDE_PROPERTY = 'transform'

type Phase = 'entering' | 'open' | 'closing'

const ROOT = 'fixed inset-0 z-60'
const CONTAINER = 'absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(var(--app-height)-var(--inset-top))] max-w-column flex-col rounded-t-[2rem] bg-(--glass-sheet) shadow-[inset_0_1px_0_var(--glass-rim),0_-10px_40px_var(--glass-shade)] outline-none data-dragging:transition-none after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-(--glass-sheet) after:content-[""]'
const SLIDE = '[transition:transform_var(--sheet-slide)]'
const CONTAINER_PHASE: Record<Phase, string> = { entering: '[transform:translateY(100%)]', open: '[transform:translateY(0)]', closing: '[transform:translateY(100%)]' }
const GRIP = 'flex shrink-0 cursor-grab touch-none justify-center pt-3.5 pb-2.5'
const HANDLE = 'h-[0.3125rem] w-11 self-center rounded-[0.1875rem] bg-line'
const CONTENT = 'flex min-h-0 flex-1 flex-col pb-(--inset-bottom)'
const BODY = "flex flex-col gap-3.5 overflow-y-auto overscroll-contain px-gutter pt-1 *:shrink-0 after:flex-[0_0_1.5rem] after:content-['']"
const SCRIM = 'absolute inset-0 size-full cursor-default border-0 bg-scrim p-0 [transition:opacity_var(--sheet-slide)]'
const SCRIM_PHASE: Record<Phase, string> = { entering: 'opacity-0', open: 'opacity-100', closing: 'opacity-0' }

export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<Phase>('entering')
  const latestOnClose = useRef(onClose)
  const finished = useRef(false)
  const keyboardOffset = useKeyboardOffset()
  const still = prefersLessMotion()

  useEffect(() => {
    latestOnClose.current = onClose
  })

  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    latestOnClose.current()
  }, [])

  const requestClose = useCallback(() => {
    if (prefersLessMotion()) finish()
    else setPhase('closing')
  }, [finish])

  const dragHandlers = useSheetDrag(dialog, scroller, (shouldClose) => {
    if (shouldClose) requestClose()
  })

  useEffect(() => {
    playHaptic('sheetRise')
    const previousFocus = document.activeElement as HTMLElement | null
    dialog.current?.focus()
    const frame = requestAnimationFrame(() => {
      void dialog.current?.offsetHeight
      setPhase('open')
    })
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === ESCAPE) requestClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [requestClose])

  useEffect(() => {
    if (phase !== 'closing') return undefined
    const timer = window.setTimeout(finish, CLOSE_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [phase, finish])

  useEffect(() => {
    const node = dialog.current
    if (!node) return undefined
    let timer = 0
    const revealField = (event: FocusEvent) => {
      const field = event.target
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => field.scrollIntoView({ block: 'center', behavior: prefersLessMotion() ? 'auto' : 'smooth' }), KEYBOARD_SETTLE_MS)
    }
    node.addEventListener('focusin', revealField)
    return () => {
      window.clearTimeout(timer)
      node.removeEventListener('focusin', revealField)
    }
  }, [])

  const finishSlide = (event: TransitionEvent) => {
    if (phase === 'closing' && event.target === event.currentTarget && event.propertyName === SLIDE_PROPERTY) finish()
  }

  return createPortal(
    <div className={ROOT}>
      <button type="button" className={`${SCRIM} ${SCRIM_PHASE[phase]}`} style={still ? { transition: 'none' } : undefined} aria-label={strings.cancel} onClick={requestClose} />
      <div ref={dialog} className={`${CONTAINER} ${CONTAINER_PHASE[phase]} ${still ? '' : SLIDE}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onTransitionEnd={finishSlide}>
        <div className={GRIP} {...dragHandlers}><span className={HANDLE} aria-hidden="true" /></div>
        <div className={CONTENT}>
          <div ref={scroller} className={BODY} style={{ paddingBottom: keyboardOffset }}>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
