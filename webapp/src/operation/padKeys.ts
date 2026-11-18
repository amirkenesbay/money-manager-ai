import { normalizeExpression } from './calc'

export const BACKSPACE = 'backspace'
export const CLEAR = 'clear'
export type PadKey = string

export function applyPadKey(current: string, key: PadKey): string {
  if (key === CLEAR) return ''
  if (key === BACKSPACE) return current.slice(0, -1)
  return normalizeExpression(current + key)
}
