import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { strings } from '../strings'
import { playHaptic } from '../telegram/haptics'
import { cn } from './cn'
import { type AnchorRect, MENU_WIDTH_PX, type MenuSide, placeMenu } from './contextMenuPlacement'

const ESCAPE = 'Escape'

const ROOT = 'fixed inset-0 z-1000'
const SCRIM = 'absolute inset-0 size-full cursor-default border-0 bg-scrim p-0 backdrop-blur-[6px]'
const PREVIEW = 'pointer-events-none absolute animate-[row-lift_0.18s_ease-out_both] motion-reduce:animate-none'
export const LIFT_SHADOW = 'shadow-[0_18px_40px_var(--glass-shade)]'
const MENU = 'absolute flex flex-col rounded-[22px] bg-(--glass-sheet) p-1.5 shadow-[inset_0_1px_0_var(--glass-rim),0_18px_40px_var(--glass-shade)] animate-[menu-pop_0.32s_cubic-bezier(0.2,0.9,0.25,1.1)_both] motion-reduce:animate-none'
const MENU_ORIGIN: Record<MenuSide, string> = { below: 'origin-top-right', above: 'origin-bottom-right' }
const ITEM = 'pressable flex min-h-12 items-center gap-3 rounded-[16px] border-0 bg-transparent px-3 text-left text-lg font-medium text-text'
const ITEM_DANGER = 'text-negative'

export interface MenuItem {
  label: string
  icon: ReactNode
  tone?: 'danger'
  onClick: () => void
}

export function ContextMenu({ anchor, preview, items, onClose }: {
  anchor: AnchorRect
  preview?: ReactNode
  items: MenuItem[]
  onClose: () => void
}) {
  const menu = useRef<HTMLDivElement>(null)
  const latestOnClose = useRef(onClose)
  const placement = placeMenu(anchor, items.length, { width: window.innerWidth, height: window.innerHeight })

  useEffect(() => {
    latestOnClose.current = onClose
  })

  useEffect(() => {
    playHaptic('sheetRise')
    const previousFocus = document.activeElement as HTMLElement | null
    menu.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === ESCAPE) latestOnClose.current()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [])

  return createPortal(
    <div className={ROOT}>
      <button type="button" className={SCRIM} aria-label={strings.cancel} onClick={onClose} />
      {preview && <div className={PREVIEW} style={{ top: anchor.top, left: anchor.left, width: anchor.width, height: anchor.height }}>{preview}</div>}
      <div ref={menu} className={cn(MENU, MENU_ORIGIN[placement.side])} style={{ ...placement.style, width: MENU_WIDTH_PX }} role="menu">
        {items.map((item) => (
          <button key={item.label} type="button" role="menuitem" className={cn(ITEM, item.tone === 'danger' && ITEM_DANGER)} onClick={() => { onClose(); item.onClick() }}>
            {item.icon}{item.label}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}
