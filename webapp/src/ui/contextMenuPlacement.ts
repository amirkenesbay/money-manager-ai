import type { CSSProperties } from 'react'

export const MENU_WIDTH_PX = 224
export const MENU_ITEM_PX = 48
const MENU_PADDING_PX = 12
const MENU_GAP_PX = 8
const VIEWPORT_MARGIN_PX = 12

export type MenuSide = 'below' | 'above'

export type AnchorRect = Pick<DOMRect, 'top' | 'left' | 'right' | 'bottom' | 'width' | 'height'>

export interface MenuPlacement {
  side: MenuSide
  style: CSSProperties
}

export function placeMenu(anchor: AnchorRect, itemCount: number, viewport: { width: number; height: number }): MenuPlacement {
  const menuHeight = itemCount * MENU_ITEM_PX + MENU_PADDING_PX
  const fitsBelow = anchor.bottom + MENU_GAP_PX + menuHeight <= viewport.height - VIEWPORT_MARGIN_PX
  const right = Math.max(VIEWPORT_MARGIN_PX, viewport.width - anchor.right)
  if (fitsBelow) return { side: 'below', style: { top: anchor.bottom + MENU_GAP_PX, right } }
  return { side: 'above', style: { bottom: viewport.height - anchor.top + MENU_GAP_PX, right } }
}
