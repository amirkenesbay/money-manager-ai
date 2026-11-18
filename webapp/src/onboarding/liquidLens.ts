const LENS_CLASS = 'tour-lens'
const DROP_CLASS = 'tour-drop'
const KICKS = ['liquid-kick-a', 'liquid-kick-b'] as const
const LENS_PADDING = 6
const LENS_MIN_RADIUS = 16
const DROP_INSET = 22
const BELOW = 'below'
const ABOVE = 'above'

export interface LiquidLens {
  follow: (target: Element | null, card: HTMLElement | null) => boolean
  kick: (card: HTMLElement | null) => void
  remove: () => void
}

const px = (value: number) => `${Math.round(value)}px`

function element(className: string): HTMLSpanElement {
  const node = document.createElement('span')
  node.className = className
  node.setAttribute('aria-hidden', 'true')
  return node
}

function restart(node: Element, step: number) {
  node.classList.remove(...KICKS)
  node.classList.add(KICKS[step % KICKS.length])
}

function radiusOf(target: Element): number {
  const own = parseFloat(getComputedStyle(target).borderTopLeftRadius)
  return Math.max(LENS_MIN_RADIUS, (Number.isFinite(own) ? own : 0) + LENS_PADDING)
}

function placeLens(lens: HTMLElement, rect: DOMRect, radius: number) {
  lens.style.setProperty('--lens-x', px(rect.left - LENS_PADDING))
  lens.style.setProperty('--lens-y', px(rect.top - LENS_PADDING))
  lens.style.setProperty('--lens-w', px(rect.width + LENS_PADDING * 2))
  lens.style.setProperty('--lens-h', px(rect.height + LENS_PADDING * 2))
  lens.style.setProperty('--lens-r', px(radius))
}

function placeDrop(drop: HTMLElement, target: DOMRect, card: DOMRect) {
  const center = target.left + target.width / 2 - card.left
  drop.style.setProperty('--drop-x', px(Math.min(Math.max(center, DROP_INSET), card.width - DROP_INSET)))
  drop.dataset.side = card.top >= target.bottom ? BELOW : ABOVE
}

export function createLiquidLens(): LiquidLens {
  const lens = element(LENS_CLASS)
  const drop = element(DROP_CLASS)
  document.body.append(lens)
  let step = 0
  let lastPlace = ''
  return {
    follow: (target, card) => {
      if (!target) return false
      const rect = target.getBoundingClientRect()
      const place = `${Math.round(rect.left)}:${Math.round(rect.top)}:${Math.round(rect.width)}:${Math.round(rect.height)}`
      const moved = lastPlace !== '' && place !== lastPlace
      lastPlace = place
      placeLens(lens, rect, radiusOf(target))
      if (card) {
        if (drop.parentElement !== card) card.append(drop)
        placeDrop(drop, rect, card.getBoundingClientRect())
      }
      return moved
    },
    kick: (card) => {
      lastPlace = ''
      step += 1
      restart(lens, step)
      restart(drop, step)
      if (card) restart(card, step)
    },
    remove: () => {
      lens.remove()
      drop.remove()
    },
  }
}
