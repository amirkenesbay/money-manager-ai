import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Category } from '../api/types'
import { holdImpact } from '../telegram/haptics'
import { tourTarget } from '../onboarding/tourTarget'
import { strings } from '../strings'
import { clampFabPoint, type FabArea, type FabPoint, fabPoint, loadFabPosition, saveFabPosition, snapFabPosition, type FabSide } from './fabPosition'
import { bankAtPoint, markBankOver } from './dropTargets'
import { GlassIcon } from './GlassIcon'
import { PlusIcon } from './icons'
import { INSET_BOTTOM_VAR, INSET_TOP_VAR } from '../telegram/telegramEnv'

const FAB = 'group/fab fixed z-5 [transition:left_320ms_var(--screen-ease),top_320ms_var(--screen-ease),opacity_280ms,translate_280ms_var(--screen-ease)] data-concealed:pointer-events-none data-concealed:translate-y-20 data-concealed:opacity-0 data-dragging:transition-none'
const FAB_BUTTON = 'grid size-(--fab-size) cursor-grab touch-none place-items-center rounded-full border-0 bg-glass-strong bg-[linear-gradient(180deg,var(--glass-rim-soft),transparent_55%)] text-text shadow-glass backdrop-glass select-none [transition:scale_var(--appear)] group-not-data-dragging/fab:active:scale-95 group-data-dragging/fab:scale-108 group-data-dragging/fab:cursor-grabbing motion-safe:group-not-data-dragging/fab:animate-[levitate_3.2s_ease-in-out_infinite]'
const FAN_ITEM = 'pressable press-well absolute bottom-1 left-1 grid animate-[fan-out_0.5s_cubic-bezier(0.3,1.3,0.5,1)_both] place-items-center rounded-full border-0 bg-(--glass-sheet) p-0 shadow-glass-sm backdrop-glass [transform:translate(var(--fan-x),var(--fan-y))]'

const TAP_DISTANCE = 6
const FALLBACK_SIZE = 56
const SAFE_TOP = 72
const DOCK_CLEARANCE = 120
const COLUMN_WIDTH = 480
const SCROLL_HIDE_OFFSET = 24
const HOLD_MS = 450
const FAN_RADIUS_REM = 5
const FAN_SPREAD_DEG = 90

interface DragStart {
  x: number
  y: number
  offsetX: number
  offsetY: number
  moved: boolean
  held: boolean
}

export function ManualFab({ quickCategories = [], onOpen, onDropOnBank }: { quickCategories?: Category[]; onOpen: (category?: Category) => void; onDropOnBank?: (bank: string) => void }) {
  const button = useRef<HTMLButtonElement>(null)
  const start = useRef<DragStart | null>(null)
  const [position, setPosition] = useState(loadFabPosition)
  const [drag, setDrag] = useState<FabPoint | null>(null)
  const [size, setSize] = useState(FALLBACK_SIZE)
  const [fanOpen, setFanOpen] = useState(false)
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const area = useFabArea()
  const hidden = useHiddenOnScrollDown() && drag === null
  const point = drag ?? fabPoint(position, area, size)

  useLayoutEffect(() => {
    if (button.current?.offsetWidth) setSize(button.current.offsetWidth)
  }, [])

  const press = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    start.current = { x: event.clientX, y: event.clientY, offsetX: event.clientX - box.left, offsetY: event.clientY - box.top, moved: false, held: false }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    if (quickCategories.length === 0) return
    hold.current = setTimeout(() => {
      const current = start.current
      if (!current || current.moved) return
      current.held = true
      holdImpact()
      setFanOpen(true)
    }, HOLD_MS)
  }

  const pick = (category: Category) => {
    setFanOpen(false)
    onOpen(category)
  }

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const current = start.current
    if (!current) return
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < TAP_DISTANCE) return
    current.moved = true
    clearTimeout(hold.current)
    setDrag(clampFabPoint({ x: event.clientX - current.offsetX, y: event.clientY - current.offsetY }, area, size))
    if (onDropOnBank) markBankOver(event.clientX, event.clientY, strings.accountRecordFrom)
  }

  const release = (event: PointerEvent<HTMLButtonElement>) => {
    const current = start.current
    start.current = null
    clearTimeout(hold.current)
    if (!current || current.held) return
    if (!current.moved || drag === null) {
      setDrag(null)
      onOpen()
      return
    }
    const bank = onDropOnBank ? bankAtPoint(event.clientX, event.clientY) : null
    if (bank && onDropOnBank) {
      setDrag(null)
      onDropOnBank(bank)
      return
    }
    const next = snapFabPosition(drag, area, size)
    saveFabPosition(next)
    setPosition(next)
    setDrag(null)
  }

  return (
    <div className={FAB} data-side={position.side} data-dragging={drag !== null || undefined} data-concealed={hidden || undefined} style={{ left: point.x, top: point.y }}>
      {fanOpen && <button type="button" className="fixed inset-0 -z-1 border-0 bg-transparent" aria-label={strings.cancel} onClick={() => setFanOpen(false)} />}
      {fanOpen && quickCategories.map((category, index) => (
        <button
          key={category.id}
          type="button"
          className={FAN_ITEM}
          aria-label={category.name}
          style={fanStyle(index, quickCategories.length, position.side)}
          onClick={() => pick(category)}
        >
          <GlassIcon emoji={category.icon} size="round" />
        </button>
      ))}
      <button
        ref={button}
        type="button"
        className={FAB_BUTTON}
        {...tourTarget('manual')}
        aria-label={strings.manualEntryLabel}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={() => { start.current = null; setDrag(null) }}
      >
        <PlusIcon />
      </button>
    </div>
  )
}

function fanStyle(index: number, count: number, side: FabSide): CSSProperties {
  const step = count > 1 ? FAN_SPREAD_DEG / (count - 1) : 0
  const degrees = (side === 'left' ? 0 : FAN_SPREAD_DEG) + index * step
  const radians = (degrees * Math.PI) / 180
  return { '--fan-x': `${Math.cos(radians) * FAN_RADIUS_REM}rem`, '--fan-y': `${-Math.sin(radians) * FAN_RADIUS_REM}rem` } as CSSProperties
}

function useFabArea(): FabArea {
  const [area, setArea] = useState(measureArea)
  useEffect(() => {
    const update = () => setArea(measureArea())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return area
}

function measureArea(): FabArea {
  const width = Math.min(window.innerWidth, COLUMN_WIDTH)
  return { left: (window.innerWidth - width) / 2, width, top: SAFE_TOP + insetOf(INSET_TOP_VAR), bottom: window.innerHeight - DOCK_CLEARANCE - insetOf(INSET_BOTTOM_VAR) }
}

function insetOf(name: string): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0
}

function useHiddenOnScrollDown(): boolean {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const update = () => {
      const now = window.scrollY
      setHidden(now > last && now > SCROLL_HIDE_OFFSET)
      last = now
    }
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])
  return hidden
}
