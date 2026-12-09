import { afterEach, describe, expect, it, vi } from 'vitest'
import { followScreenSize } from './screenSize'

describe('followScreenSize', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps the tallest height so a keyboard shrinking the window does not mark the screen short', () => {
    vi.stubGlobal('innerHeight', 874)
    followScreenSize()
    vi.stubGlobal('innerHeight', 546)
    window.dispatchEvent(new Event('resize'))

    expect(document.documentElement.hasAttribute('data-short')).toBe(false)
    expect(document.documentElement.hasAttribute('data-compact')).toBe(false)
  })

  it('marks a small phone short', () => {
    vi.stubGlobal('innerHeight', 667)
    followScreenSize()

    expect(document.documentElement.hasAttribute('data-short')).toBe(true)
    expect(document.documentElement.hasAttribute('data-compact')).toBe(true)
  })
})
