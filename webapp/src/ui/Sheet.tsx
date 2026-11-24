import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Sheet as ModalSheet } from 'react-modal-sheet'
import { strings } from '../strings'
import { LIQUID_TWEEN } from './liquid'
import { prefersLessMotion } from './motion'
import { playHaptic } from '../telegram/haptics'
import { useKeyboardOffset } from './useKeyboardOffset'

const ESCAPE = 'Escape'
const DRAG_CLOSE_SHARE = 0.25
const KEYBOARD_SETTLE_MS = 350

const CONTAINER = 'right-0 mx-auto max-w-column rounded-t-[2rem] bg-(--glass-sheet) shadow-[inset_0_1px_0_var(--glass-rim),0_-10px_40px_var(--glass-shade)] outline-none backdrop-sheet'
const GRIP = 'flex cursor-grab touch-none justify-center pt-3.5 pb-2.5'
const HANDLE = 'h-[0.3125rem] w-11 self-center rounded-[0.1875rem] bg-line'
const BODY = "flex flex-col gap-3.5 px-gutter pt-1 *:shrink-0 after:flex-[0_0_1.5rem] after:content-['']"
const SCRIM = 'cursor-default border-0 bg-scrim p-0'

export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(true)
  const close = useRef(onClose)
  const keyboardOffset = useKeyboardOffset()

  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    playHaptic('sheetRise')
    const previousFocus = document.activeElement as HTMLElement | null
    dialog.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === ESCAPE) setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [])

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

  return (
    <ModalSheet isOpen={open} onClose={() => setOpen(false)} onCloseEnd={() => close.current()} detent="content" unstyled avoidKeyboard={false} tweenConfig={LIQUID_TWEEN}
      dragCloseThreshold={DRAG_CLOSE_SHARE} prefersReducedMotion={prefersLessMotion()}>
      <ModalSheet.Container ref={dialog} className={CONTAINER} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <ModalSheet.Header className={GRIP}><span className={HANDLE} aria-hidden="true" /></ModalSheet.Header>
        <ModalSheet.Content className="pb-(--inset-bottom)" scrollClassName={BODY} scrollStyle={{ paddingBottom: keyboardOffset }} disableDrag={({ scrollPosition }) => scrollPosition !== undefined && scrollPosition !== 'top'}>
          {children}
        </ModalSheet.Content>
      </ModalSheet.Container>
      <ModalSheet.Backdrop className={SCRIM} aria-label={strings.cancel} onTap={() => setOpen(false)} />
    </ModalSheet>
  )
}
