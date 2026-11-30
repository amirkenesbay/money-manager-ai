import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

const SLOW_RUNNER_WAIT_MS = 5000

configure({ asyncUtilTimeout: SLOW_RUNNER_WAIT_MS })

afterEach(async () => {
  cleanup()
  const { clearAsyncCache } = await import('../api/useAsync')
  clearAsyncCache()
})

class StillResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!('ResizeObserver' in globalThis)) Object.defineProperty(globalThis, 'ResizeObserver', { value: StillResizeObserver, writable: true })

vi.mock('react-modal-sheet', () => import('./modalSheetMock'))
vi.mock('@number-flow/react', () => import('./numberFlowMock'))
vi.mock('canvas-confetti', () => ({ default: () => Promise.resolve() }))

const POPOVER_OPEN = ':popover-open'
const nativeMatches = Element.prototype.matches
Object.assign(Element.prototype, {
  matches(this: Element, selector: string) {
    return selector === POPOVER_OPEN ? false : nativeMatches.call(this, selector)
  },
})
if (!('showPopover' in HTMLElement.prototype)) {
  Object.assign(HTMLElement.prototype, { showPopover() {}, hidePopover() {} })
}
if (!('scrollIntoView' in Element.prototype)) {
  Object.assign(Element.prototype, { scrollIntoView() {} })
}
if (!('setPointerCapture' in Element.prototype)) {
  Object.assign(Element.prototype, { setPointerCapture() {}, releasePointerCapture() {} })
}
