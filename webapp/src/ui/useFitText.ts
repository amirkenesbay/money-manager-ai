import { useLayoutEffect, useRef } from 'react'

const FIT_SCALE_VAR = '--fit-scale'
const MIN_SCALE = 0.5
const FIT_SLACK = 0.98
const CLIPPED_ATTRIBUTE = 'data-clipped'

function fitScale(element: HTMLElement): number {
  element.style.setProperty(FIT_SCALE_VAR, '1')
  const ratio = element.clientWidth / element.scrollWidth
  return ratio >= 1 ? 1 : Math.max(MIN_SCALE, ratio * FIT_SLACK)
}

function fit(element: HTMLElement) {
  element.style.setProperty(FIT_SCALE_VAR, String(fitScale(element)))
  element.scrollLeft = element.scrollWidth
  element.toggleAttribute(CLIPPED_ATTRIBUTE, element.scrollWidth > element.clientWidth)
}

export function useFitText<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    fit(element)
    const refit = () => fit(element)
    window.addEventListener('resize', refit)
    return () => window.removeEventListener('resize', refit)
  }, [text])
  return ref
}
