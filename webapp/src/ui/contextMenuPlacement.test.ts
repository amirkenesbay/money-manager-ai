import { describe, expect, it } from 'vitest'
import { type AnchorRect, MENU_WIDTH_PX, placeMenu } from './contextMenuPlacement'

const VIEWPORT = { width: 390, height: 844 }
const rowAt = (top: number): AnchorRect => ({ top, bottom: top + 60, left: 16, right: 374, width: 358, height: 60 })

describe('placeMenu', () => {
  it('opens below the row when there is room', () => {
    const placement = placeMenu(rowAt(200), 4, VIEWPORT)

    expect(placement.side).toBe('below')
    expect(placement.style).toEqual({ top: 268, right: 16 })
  })

  it('opens above the row near the bottom of the screen', () => {
    const placement = placeMenu(rowAt(760), 4, VIEWPORT)

    expect(placement.side).toBe('above')
    expect(placement.style).toEqual({ bottom: 92, right: 16 })
  })

  it('stays narrower than the screen', () => {
    expect(MENU_WIDTH_PX).toBeLessThan(VIEWPORT.width)
  })
})
