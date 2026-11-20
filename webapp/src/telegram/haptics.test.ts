import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hapticFeedback } from '@tma.js/sdk-react'
import { playHaptic } from './haptics'

vi.mock('@tma.js/sdk-react', () => ({
  hapticFeedback: {
    impactOccurred: { ifAvailable: vi.fn() },
    notificationOccurred: { ifAvailable: vi.fn() },
    selectionChanged: { ifAvailable: vi.fn() },
  },
  closingBehavior: { enableConfirmation: { ifAvailable: vi.fn() }, disableConfirmation: { ifAvailable: vi.fn() } },
}))

const impact = hapticFeedback.impactOccurred.ifAvailable as unknown as ReturnType<typeof vi.fn>

describe('playHaptic', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    impact.mockClear()
  })

  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it('fires the first step immediately and the rest at their times', () => {
    playHaptic('coinDrop')
    expect(impact.mock.calls).toEqual([['rigid']])
    vi.advanceTimersByTime(90)
    expect(impact.mock.calls).toEqual([['rigid'], ['light']])
    vi.advanceTimersByTime(120)
    expect(impact.mock.calls).toEqual([['rigid'], ['light'], ['soft'], ['soft']])
  })

  it('cancels pending steps of the previous pattern', () => {
    playHaptic('coinDrop')
    playHaptic('bubblePop')
    vi.advanceTimersByTime(1000)
    expect(impact.mock.calls).toEqual([['rigid'], ['rigid']])
  })
})
