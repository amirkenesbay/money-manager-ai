const ACTION_SHARE = 0.4

export type SwipeOutcome = 'left' | 'right' | null

export function swipeOutcome(offset: number, width: number): SwipeOutcome {
  if (Math.abs(offset) <= width * ACTION_SHARE) return null
  return offset < 0 ? 'left' : 'right'
}

export const pastAction = (offset: number, width: number): boolean => swipeOutcome(offset, width) !== null
