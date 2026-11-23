import { type CSSProperties, type ReactNode, useRef } from 'react'
import { motion, type PanInfo, useDragControls } from 'motion/react'
import type { Currency } from '../api/types'
import { formatMoney } from '../format'
import { SNAPPY_SPRING } from '../ui/motion'
import { strings } from '../strings'
import { MoneyFlow } from '../ui/MoneyFlow'
import { ChevronRightIcon } from '../ui/icons'
import { type AccountShape, type Bank, bankShape, tintOf } from './accountLook'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { type BankDrop, bankDragId, type HomeDrag } from '../dashboard/homeDrag'
import { useDragClickGuard } from '../ui/dnd'
import { bankDropProps } from '../ui/dropTargets'
import { cn } from '../ui/cn'
import { AccountGlows } from './AccountGlows'
import { CARD_SURFACE, CARD_TEXT_SHADOW } from './accountStyles'
import { AMOUNT } from '../ui/textStyles'
import { type LimitedAccount, limitChip, tightestLimit } from './accountLimit'
import { CardLimitChip, CardLimitRing } from './CardLimit'

const SLOT = 'absolute top-0 left-(--gutter) h-[100px] w-[200px] origin-left will-change-transform'
const CAROUSEL_CARD = cn(CARD_SURFACE, "group/card size-full rounded-[22px] shadow-[inset_0_1px_0_var(--acc-card-rim),inset_0_-1px_1px_var(--acc-card-rim-soft),0_14px_34px_var(--glass-shade)] select-none [-webkit-touch-callout:none] [transition:filter_0.35s,box-shadow_0.25s] data-drop-over:[filter:none] data-drop-over:shadow-[inset_0_1px_0_var(--acc-card-rim),0_0_0_2px_var(--bg),0_0_0_4px_var(--accent),0_14px_34px_var(--glass-accent-glow)] data-drop-over:after:absolute data-drop-over:after:top-[2.375rem] data-drop-over:after:left-3.5 data-drop-over:after:text-[1.25rem] data-drop-over:after:font-bold data-drop-over:after:content-[attr(data-drop-over)] motion-reduce:transition-none")
const LIFTED = 'shadow-[inset_0_1px_0_var(--acc-card-rim),0_24px_48px_var(--glass-shade)]'
const SHEEN = 'pointer-events-none absolute -inset-x-[60%] -inset-y-[40%] bg-[linear-gradient(115deg,transparent_42%,rgba(255,255,255,0.32)_50%,transparent_58%)] [transform:translateX(-60%)] group-data-on/card:animate-[acc-sweep_1.1s_0.2s_ease-out_both] motion-reduce:group-data-on/card:animate-none'
const DOT = 'block h-[7px] w-[7px] rounded-[4px] bg-line [transition:width_0.3s_var(--acc-spring),background_0.3s] motion-reduce:transition-none'

const CARD_GAP_PX = 210
const SIDE_SCALE = 0.9
const ALL_TINT = '#1f9d5c'
const ALL_KEY = 'all'
const ALL_SHAPE: AccountShape = 'card'
const MULTI_ACCOUNT_COUNT = 2
const TOP_LAYER = 10
const SWIPE_PX = 40
const SWIPE_VELOCITY = 300
const STRIP_ELASTIC = 0.9
const PRESSED_CARD = { scale: 0.97 }

interface Slide {
  key: string
  name: string
  balance: number
  tint: string
  shape: AccountShape
  limited: LimitedAccount | null
  accountCount: number
}

export function AccountCarousel({ banks, total, active, currency, language, onSelect, onOpen }: {
  banks: Bank[]
  total: number
  active: number
  currency: Currency
  language: string
  onSelect: (index: number) => void
  onOpen: (index: number) => void
}) {
  const slides: Slide[] = [
    { key: ALL_KEY, name: strings.accountsAll, balance: total, tint: ALL_TINT, shape: ALL_SHAPE, limited: null, accountCount: 0 },
    ...banks.map((bank) => ({ key: bank.name, name: bank.name, balance: bank.balance, tint: tintOf(bank.color), shape: bankShape(bank.name), limited: tightestLimit(bank.accounts), accountCount: bank.accounts.length })),
  ]
  const last = slides.length - 1
  const strip = useDragControls()
  const swiped = useRef(false)
  const justDragged = useDragClickGuard(() => strip.cancel())
  const money = (value: number) => formatMoney(String(value), currency, language)

  const settle = (_: unknown, info: PanInfo) => {
    const next = info.offset.x < -SWIPE_PX || info.velocity.x < -SWIPE_VELOCITY ? active + 1 : info.offset.x > SWIPE_PX || info.velocity.x > SWIPE_VELOCITY ? active - 1 : active
    onSelect(Math.min(Math.max(next, 0), last))
    setTimeout(() => { swiped.current = false })
  }

  return (
    <>
      <motion.div
        data-pinned
        className="relative -mx-4 h-[100px] flex-none touch-pan-y overflow-x-clip"
        role="tablist"
        aria-label={strings.accountsTitle}
        drag="x"
        dragControls={strip}
        dragListener={false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={STRIP_ELASTIC}
        dragSnapToOrigin
        onPointerDown={(event) => strip.start(event)}
        onDragStart={() => { swiped.current = true }}
        onDragEnd={settle}
      >
        {slides.map((slide, index) => (
          <CarouselCard
            key={slide.key}
            slide={slide}
            offset={index - active}
            label={strings.accountOpen(slide.name, money(slide.balance))}
            currency={currency}
            language={language}
            onTap={() => {
              if (swiped.current || justDragged()) return
              if (index === active) onOpen(index)
              else onSelect(index)
            }}
          />
        ))}
      </motion.div>
      <div data-pinned className="-mt-1.5 flex justify-center gap-0.5">
        {slides.map((slide, index) => (
          <button key={slide.key} type="button" className="grid size-7 place-items-center border-0 bg-transparent p-0" aria-label={slide.name} onClick={() => onSelect(index)}><i className={cn(DOT, index === active && 'w-[22px] bg-text')} /></button>
        ))}
      </div>
    </>
  )
}

function CarouselCard({ slide, offset, label, currency, language, onTap }: {
  slide: Slide
  offset: number
  label: string
  currency: Currency
  language: string
  onTap: () => void
}) {
  const bank = slide.key !== ALL_KEY
  const dragId = bankDragId(slide.key)
  const drag = useDraggable({ id: dragId, data: { kind: 'bank', bank: slide.key, tint: slide.tint, balance: slide.balance } satisfies HomeDrag, disabled: !bank })
  const drop = useDroppable({ id: dragId, data: { bank: slide.key } satisfies BankDrop, disabled: !bank })
  const target = drop.isOver && drop.active?.id !== dragId
  const far = Math.abs(offset) > 1
  const hidden = far || offset < 0
  const slot = { x: offset * CARD_GAP_PX, scale: offset === 0 ? 1 : SIDE_SCALE, opacity: hidden ? 0 : 1 }
  const setRefs = (node: HTMLElement | null) => {
    drag.setNodeRef(node)
    drop.setNodeRef(node)
  }
  return (
    <motion.div className={SLOT} initial={false} animate={slot} transition={SNAPPY_SPRING} style={{ zIndex: TOP_LAYER - Math.abs(offset) }}>
      <motion.button
        ref={setRefs}
        type="button"
        role="tab"
        aria-selected={offset === 0}
        tabIndex={hidden ? -1 : 0}
        className={cn(CAROUSEL_CARD, offset !== 0 && '[filter:saturate(0.75)]', drag.isDragging && LIFTED)}
        data-on={offset === 0 || undefined}
        data-lifted={drag.isDragging || undefined}
        aria-label={label}
        style={{ '--t': slide.tint } as CSSProperties}
        whileTap={PRESSED_CARD}
        onClick={onTap}
        {...(bank ? bankDropProps(slide.key) : {})}
        {...(target ? { 'data-drop-over': strings.accountDropHere } : {})}
        {...(bank ? drag.listeners : {})}
      >
        <CardFace name={slide.name} balance={slide.balance} currency={currency} language={language} memoryKey={`acc-${slide.key}`}
          badge={slide.limited && <CardLimitRing limited={slide.limited} shape={slide.shape} tint={slide.tint} bank={slide.name} />}>
          {slide.limited && <CardLimitChip limited={slide.limited} chip={limitChip(slide.limited, slide.accountCount >= MULTI_ACCOUNT_COUNT, currency, language)} />}
        </CardFace>
      </motion.button>
    </motion.div>
  )
}

function CardFace({ name, balance, currency, language, memoryKey, badge, children }: { name: string; balance: number; currency: Currency; language: string; memoryKey: string; badge?: ReactNode; children?: ReactNode }) {
  return (
    <>
      <AccountGlows place="carousel" />
      <span className={SHEEN} aria-hidden="true" />
      <span className={cn('relative flex items-center justify-between gap-1.5 px-3.5 pt-3 text-md font-semibold [&>svg]:flex-none [&>svg]:opacity-85', badge && 'pr-12')}><span className="truncate">{name}</span>{!badge && <ChevronRightIcon />}</span>
      {badge && <span className="absolute top-2 right-2">{badge}</span>}
      <MoneyFlow amount={balance} currency={currency} language={language} memoryKey={memoryKey} secret className={cn(AMOUNT, 'relative px-3.5 pt-2 text-[1.25rem] tracking-[-0.01em] group-data-drop-over/card:opacity-0', CARD_TEXT_SHADOW)} />
      {children}
    </>
  )
}

export function CarouselCardGhost({ name, tint, balance, currency, language }: { name: string; tint: string; balance: number; currency: Currency; language: string }) {
  return (
    <div className={cn(SLOT, 'static [transform:rotate(-3deg)_scale(1.04)]')}>
      <div className={cn(CAROUSEL_CARD, LIFTED)} data-on data-lifted style={{ '--t': tint } as CSSProperties}>
        <CardFace name={name} balance={balance} currency={currency} language={language} memoryKey={`acc-ghost-${name}`} />
      </div>
    </div>
  )
}
