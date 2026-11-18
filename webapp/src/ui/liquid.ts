import { useState } from 'react'

const KICKS = ['liquid-kick-a', 'liquid-kick-b'] as const

export const LIQUID_SPRING = { type: 'spring', stiffness: 380, damping: 24, mass: 0.9 } as const

export const LIQUID_TWEEN = { ease: [0.34, 1.32, 0.64, 1] as [number, number, number, number], duration: 0.5 }

export function useLiquidKick(value: unknown): string {
  const [seen, setSeen] = useState({ value, kicks: 0 })
  if (!Object.is(seen.value, value)) {
    const kicks = seen.kicks + 1
    setSeen({ value, kicks })
    return KICKS[kicks % KICKS.length]
  }
  return seen.kicks === 0 ? '' : KICKS[seen.kicks % KICKS.length]
}
