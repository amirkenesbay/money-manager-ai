const OPEN_PX = 56
const OPEN_VELOCITY = 300
const FULL_SHARE = 0.7
const FULL_VELOCITY = 1800

export type RevealOutcome = 'open' | 'closed' | 'full'

export interface RevealRelease {
  origin: number
  offset: number
  velocity: number
  openWidth: number
  rowWidth: number
  fullSwipe: boolean
}

export const isFullSwipe = (displacement: number, rowWidth: number): boolean => -displacement > rowWidth * FULL_SHARE

export function revealOutcome({ origin, offset, velocity, openWidth, rowWidth, fullSwipe }: RevealRelease): RevealOutcome {
  const displacement = origin + offset
  const flung = velocity < -FULL_VELOCITY && -displacement > openWidth
  if (fullSwipe && (isFullSwipe(displacement, rowWidth) || flung)) return 'full'
  return offset < -OPEN_PX || velocity < -OPEN_VELOCITY ? 'open' : 'closed'
}
