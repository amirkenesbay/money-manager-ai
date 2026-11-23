import { useState } from 'react'
import { amountOfExpression } from '../operation/calc'
import { applyPadKey, type PadKey } from '../operation/padKeys'

const ZERO = '0'

export const amountOfText = (text: string): string | null => (text.trim() === '' ? ZERO : amountOfExpression(text))

export function useAmountText(initial: string) {
  const [text, setText] = useState(Number(initial) === 0 ? '' : initial)
  const press = (key: PadKey) => setText((current) => applyPadKey(current, key))
  return { text, amount: amountOfText(text), press, set: setText }
}
