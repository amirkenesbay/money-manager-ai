import confetti from 'canvas-confetti'
import { notifyOutcome } from '../telegram/haptics'
import { prefersLessMotion } from './motion'

const COIN = 'pointer-events-none fixed z-20 size-[1.375rem] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe08a,#e0a800)] shadow-[0_2px_4px_rgba(0,0,0,0.25)]'

const PIECES = 90
const SPREAD_DEG = 75
const START_VELOCITY = 38
const CONFETTI_ORIGIN = { x: 0.5, y: 0.6 }
const COLORS = ['#16a35c', '#5fb4f2', '#f3b448', '#e5484d', '#7a6cf0']
const COIN_COUNT = 6
const COIN_STAGGER_MS = 90
const COIN_FLIGHT_MS = 700

export function burstConfetti(): void {
  notifyOutcome('success')
  if (prefersLessMotion()) return
  void confetti({ particleCount: PIECES, spread: SPREAD_DEG, startVelocity: START_VELOCITY, origin: CONFETTI_ORIGIN, colors: COLORS, disableForReducedMotion: true })
}

export function flyCoins(from: Element, to: Element): void {
  if (prefersLessMotion() || typeof document.body.animate !== 'function') return
  const start = from.getBoundingClientRect()
  const end = to.getBoundingClientRect()
  Array.from({ length: COIN_COUNT }).forEach((_, index) => {
    const coin = document.createElement('span')
    coin.className = COIN
    coin.style.left = `${start.left + start.width / 2}px`
    coin.style.top = `${start.top + start.height / 2}px`
    document.body.appendChild(coin)
    coin.animate(
      [{ transform: 'translate(-50%, -50%)' }, { transform: `translate(calc(-50% + ${end.left + end.width / 2 - start.left - start.width / 2}px), calc(-50% + ${end.top + end.height / 2 - start.top - start.height / 2}px)) scale(0.6)` }],
      { duration: COIN_FLIGHT_MS, delay: index * COIN_STAGGER_MS, easing: 'cubic-bezier(0.4, -0.4, 0.6, 1.4)', fill: 'forwards' },
    ).onfinish = () => coin.remove()
  })
}
