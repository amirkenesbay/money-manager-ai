import { describe, expect, it } from 'vitest'
import { isFullSwipe, revealOutcome, type RevealRelease } from './revealOutcome'

const ROW_WIDTH = 358
const OPEN_WIDTH = 168
const release = (overrides: Partial<RevealRelease>): RevealRelease => ({ origin: 0, offset: 0, velocity: 0, openWidth: OPEN_WIDTH, rowWidth: ROW_WIDTH, fullSwipe: true, ...overrides })

describe('revealOutcome', () => {
  it('stays closed on a short drag', () => {
    expect(revealOutcome(release({ offset: -30 }))).toBe('closed')
  })

  it('opens the buttons past the open distance', () => {
    expect(revealOutcome(release({ offset: -90 }))).toBe('open')
  })

  it('opens the buttons on a quick flick', () => {
    expect(revealOutcome(release({ offset: -20, velocity: -500 }))).toBe('open')
  })

  it('runs the full action past the full threshold', () => {
    expect(revealOutcome(release({ offset: -260 }))).toBe('full')
  })

  it('runs the full action on a fast fling beyond the buttons', () => {
    expect(revealOutcome(release({ offset: -200, velocity: -2500 }))).toBe('full')
  })

  it('does not treat a fast fling inside the buttons as full', () => {
    expect(revealOutcome(release({ offset: -100, velocity: -2500 }))).toBe('open')
  })

  it('counts the opened position when the drag starts from open', () => {
    expect(revealOutcome(release({ origin: -OPEN_WIDTH, offset: -100 }))).toBe('full')
  })

  it('never runs the full action when it is disabled', () => {
    expect(revealOutcome(release({ offset: -300, fullSwipe: false }))).toBe('open')
  })
})

describe('isFullSwipe', () => {
  it('only counts leftward displacement past the threshold', () => {
    expect(isFullSwipe(-100, ROW_WIDTH)).toBe(false)
    expect(isFullSwipe(-251, ROW_WIDTH)).toBe(true)
    expect(isFullSwipe(300, ROW_WIDTH)).toBe(false)
  })
})
