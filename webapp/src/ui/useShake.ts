import { useState } from 'react'
import { notifyOutcome } from '../telegram/haptics'

export const SHAKE = 'data-shaking:animate-[shake_0.4s]'

export interface ShakeProps {
  'data-shaking': true | undefined
  onAnimationEnd: () => void
}

export function useShake(): { shakeProps: ShakeProps; shake: () => void } {
  const [shaking, setShaking] = useState(false)
  return {
    shakeProps: { 'data-shaking': shaking || undefined, onAnimationEnd: () => setShaking(false) },
    shake: () => {
      notifyOutcome('error')
      setShaking(true)
    },
  }
}
