import { useCallback, useEffect, useRef } from 'react'
import { prefersLessMotion } from './motion'

const TYPING_STEP_MS = 55

export function useTypewriter(write: (text: string) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const cancel = useCallback(() => clearTimeout(timer.current), [])

  useEffect(() => cancel, [cancel])

  const type = (text: string) => {
    cancel()
    if (prefersLessMotion()) {
      write(text)
      return
    }
    const step = (count: number) => {
      write(text.slice(0, count))
      if (count < text.length) timer.current = setTimeout(() => step(count + 1), TYPING_STEP_MS)
    }
    step(1)
  }

  return { type, cancel }
}
