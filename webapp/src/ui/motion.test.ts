import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withMotion } from './motion'

const mountScreen = () => {
  document.body.innerHTML = '<main data-screen><section id="page"></section><nav id="dock" style="position: fixed"></nav><div hidden><section id="inactive"></section></div></main>'
  const animated: string[] = []
  Element.prototype.animate = vi.fn(function (this: Element) {
    animated.push(this.id)
    return {} as Animation
  })
  return animated
}

describe('withMotion', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
  })

  afterEach(() => {
    document.body.innerHTML = ''
    Reflect.deleteProperty(Element.prototype, 'animate')
    vi.unstubAllGlobals()
  })

  it('applies the change and slides in the visible screen, not fixed or hidden parts', () => {
    const animated = mountScreen()
    const update = vi.fn()

    withMotion('forward', update)

    expect(update).toHaveBeenCalledOnce()
    expect(animated).toEqual(['page'])
  })

  it('applies a dismiss without animating', () => {
    const animated = mountScreen()
    const update = vi.fn()

    withMotion('dismiss', update)

    expect(update).toHaveBeenCalledOnce()
    expect(animated).toEqual([])
  })

  it('skips the animation when the user asks for less motion', () => {
    const animated = mountScreen()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
    const update = vi.fn()

    withMotion('back', update)

    expect(update).toHaveBeenCalledOnce()
    expect(animated).toEqual([])
  })
})
