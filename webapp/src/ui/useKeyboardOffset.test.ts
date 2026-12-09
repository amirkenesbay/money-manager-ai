import { describe, expect, it } from 'vitest'
import { keyboardOverlap } from './useKeyboardOffset'

describe('keyboardOverlap', () => {
  it('lifts by the keyboard when the layout still reaches under it', () => {
    expect(keyboardOverlap(844, 0, 508)).toBe(336)
  })

  it('does not lift again when the app was already shrunk above the keyboard', () => {
    expect(keyboardOverlap(508, 0, 508)).toBe(0)
  })

  it('accounts for the page scrolled under the keyboard', () => {
    expect(keyboardOverlap(844, 120, 388)).toBe(336)
  })

  it('ignores a small leftover gap after the keyboard closes', () => {
    expect(keyboardOverlap(844, 0, 820)).toBe(0)
  })
})
