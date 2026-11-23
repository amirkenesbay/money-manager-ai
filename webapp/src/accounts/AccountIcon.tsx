import type { CSSProperties } from 'react'
import { cn } from '../ui/cn'
import type { AccountShape } from './accountLook'
import { bankLogo } from './banks/bankLogos'

const SHAPES: Record<AccountShape, { back: string; front: string }> = {
  card: { back: 'M5.5 5h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', front: 'M6.2 13.5h5.6a1.2 1.2 0 0 1 0 2.5H6.2a1.2 1.2 0 0 1 0-2.5z' },
  cash: { back: 'M5.5 6h13a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z', front: 'M12 8.7a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6z' },
  safe: { back: 'M4 10l8-5.5 8 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z', front: 'M9.5 12h5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 16.5v-3A1.5 1.5 0 0 1 9.5 12z' },
  credit: { back: 'M5.5 5h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', front: 'M2.5 8.5h19v3h-19z' },
  wallet: { back: 'M5.5 5h12A2.5 2.5 0 0 1 20 7.5V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5A2.5 2.5 0 0 1 5.5 5z', front: 'M15 10.5h4a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2z' },
}

type IconSize = 'md' | 'mini' | 'lg' | 'big' | 'hero' | 'chip' | 'bubble'

const TILE = 'grid size-[2.375rem] flex-none place-items-center rounded-xl bg-[color-mix(in_srgb,var(--t)_30%,var(--glass-fill-strong))] shadow-[inset_0_1px_0_var(--glass-rim)] [&>svg]:size-[1.375rem]'
const LOGO_TILE = 'relative overflow-hidden bg-transparent shadow-[0_4px_12px_var(--glass-shade)] after:absolute after:inset-0 after:rounded-[inherit] after:bg-[linear-gradient(160deg,rgba(255,255,255,0.32),transparent_46%)] after:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),inset_0_0_0_1px_rgba(255,255,255,0.16)]'
const ON_CARD = 'bg-(--acc-card-chip) shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]'

const SIZES: Record<IconSize, string> = {
  md: '',
  mini: 'absolute top-2.5 left-2.5 size-7 rounded-[0.5625rem] [&>svg]:size-[1.0625rem]',
  lg: 'size-[2.875rem] rounded-[0.9375rem] [&>svg]:size-7',
  big: 'size-14 rounded-[1.125rem] [&>svg]:size-8',
  hero: 'size-[4.75rem] rounded-3xl [&>svg]:size-[2.875rem]',
  chip: 'size-8 rounded-full [&>svg]:size-[1.125rem]',
  bubble: 'size-13 rounded-full bg-[color-mix(in_srgb,var(--t)_55%,var(--glass-fill-strong))] shadow-[inset_0_1px_0_var(--glass-rim),0_6px_16px_var(--glass-shade)] [&>svg]:size-7',
}

export function AccountIcon({ shape, tint, bank, size = 'md', onCard = false }: { shape: AccountShape; tint: string; bank?: string; size?: IconSize; onCard?: boolean }) {
  const logo = shape === 'card' && bank ? bankLogo(bank) : null
  if (logo) {
    return (
      <span className={cn(TILE, LOGO_TILE, SIZES[size])} aria-hidden="true">
        <img src={logo} alt="" className="size-full object-cover" decoding="async" draggable={false} />
      </span>
    )
  }
  const { back, front } = SHAPES[shape]
  return (
    <span className={cn(TILE, onCard && ON_CARD, SIZES[size])} style={{ '--t': tint } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path className={onCard ? 'fill-[color-mix(in_srgb,var(--t)_70%,#000)]' : 'fill-(--t)'} d={back} />
        <path className={onCard ? 'fill-[rgba(255,255,255,0.88)] stroke-white [stroke-width:0.6]' : 'fill-(--glass-frost) stroke-(--glass-frost-edge) [stroke-width:0.8]'} d={front} />
      </svg>
    </span>
  )
}
