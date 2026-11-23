import type { CSSProperties, ReactNode } from 'react'
import { cn } from './cn'
import { GLASS_ICON, GLASS_ICON_SIZES, type GlassIconSize } from './glassIconStyles'

export type GlassKind =
  | 'food' | 'cafe' | 'car' | 'health' | 'home' | 'fun' | 'pay' | 'gift' | 'other' | 'kids' | 'plane' | 'work' | 'phone' | 'bell'
  | 'groups' | 'categories' | 'recurring' | 'debts' | 'converter' | 'export' | 'import' | 'digests'
  | 'chat' | 'language' | 'currency' | 'clock' | 'calendar' | 'wallet' | 'help' | 'device' | 'theme'
  | 'family' | 'pair' | 'flat' | 'trip' | 'office' | 'custom'

interface Shape {
  tone: string
  back: ReactNode
  front: ReactNode
}

const BK = 'fill-(--t)'
const FR = 'fill-(--glass-frost) stroke-(--glass-frost-edge) [stroke-width:0.8]'

const SHAPES: Record<GlassKind, Shape> = {
  food: { tone: 'green', back: <circle className={BK} cx="15.5" cy="6.5" r="4" />, front: <path className={FR} d="M4.5 9.5h15l-1.3 9.6a2.2 2.2 0 0 1-2.2 1.9H8a2.2 2.2 0 0 1-2.2-1.9z" /> },
  cafe: { tone: 'amber', back: <path className={BK} d="M3 17.5h16a1.5 1.5 0 0 1 0 3H3a1.5 1.5 0 0 1 0-3zM15.5 8h2a3 3 0 0 1 0 6h-2v-2h2a1 1 0 0 0 0-2h-2z" />, front: <path className={FR} d="M4 5.5h12.5v6.5a5 5 0 0 1-5 5h-2.5a5 5 0 0 1-5-5z" /> },
  car: { tone: 'blue', back: <path className={BK} d="M3 13.5l2-5.2A2.2 2.2 0 0 1 7.1 7h9.8a2.2 2.2 0 0 1 2.1 1.3l2 5.2V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />, front: <path className={FR} d="M7.5 15a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2zM16.5 15a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2zM7 9h10l1.2 3.4H5.8z" /> },
  health: { tone: 'red', back: <path className={BK} d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 6-9 11.5-9 11.5z" />, front: <path className={FR} d="M14.5 11h2.5v2.5h2.5V16H17v2.5h-2.5V16H12v-2.5h2.5z" /> },
  home: { tone: 'violet', back: <path className={BK} d="M3 11l9-7.2 9 7.2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />, front: <rect className={FR} x="9.5" y="12.5" width="5" height="8.5" rx="1.6" /> },
  fun: { tone: 'pink', back: <path className={BK} d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z" />, front: <path className={FR} d="M12 8.2l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" /> },
  pay: { tone: 'green', back: <circle className={BK} cx="9" cy="12" r="7" />, front: <circle className={FR} cx="15" cy="12" r="7" /> },
  gift: { tone: 'pink', back: <rect className={BK} x="3.5" y="9" width="17" height="12" rx="2.5" />, front: <path className={FR} d="M10 5h4v16h-4zM4.1 7h15.8a1.6 1.6 0 0 1 1.6 1.6v1.3a1.6 1.6 0 0 1-1.6 1.6H4.1a1.6 1.6 0 0 1-1.6-1.6V8.6A1.6 1.6 0 0 1 4.1 7z" /> },
  other: { tone: 'slate', back: <circle className={BK} cx="12" cy="12" r="9" />, front: <path className={FR} d="M7.5 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM16.5 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z" /> },
  kids: { tone: 'yellow', back: <circle className={BK} cx="12" cy="12" r="9" />, front: <path className={FR} d="M9 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM15 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM8.5 14.5h7a3.5 3.5 0 0 1-7 0z" /> },
  plane: { tone: 'blue', back: <path className={BK} d="M2.5 13.5l19-8-6 16-3.5-6.5z" />, front: <path className={FR} d="M12 15l9.5-9.5-6.8 9.8z" /> },
  work: { tone: 'amber', back: <rect className={BK} x="3" y="7" width="18" height="13" rx="3" />, front: <path className={FR} d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 11.5h18v3H3z" /> },
  phone: { tone: 'blue', back: <rect className={BK} x="6" y="2.5" width="12" height="19" rx="3" />, front: <rect className={FR} x="8" y="5" width="8" height="12" rx="1.5" /> },
  bell: { tone: 'amber', back: <path className={BK} d="M5.5 16.5V11a6.5 6.5 0 0 1 13 0v5.5l1.5 2h-16z" />, front: <circle className={FR} cx="12" cy="19.5" r="2.6" /> },
  groups: { tone: 'blue', back: <path className={BK} d="M8.5 4.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zM2 20.5a6.5 6.5 0 0 1 13 0z" />, front: <path className={FR} d="M16 6.4a3.1 3.1 0 1 1 0 6.2 3.1 3.1 0 0 1 0-6.2zM10.5 21a5.5 5.5 0 0 1 11 0z" /> },
  categories: { tone: 'violet', back: <path className={BK} d="M5.5 3h3A2.5 2.5 0 0 1 11 5.5v3A2.5 2.5 0 0 1 8.5 11h-3A2.5 2.5 0 0 1 3 8.5v-3A2.5 2.5 0 0 1 5.5 3zM15.5 13h3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5h-3a2.5 2.5 0 0 1-2.5-2.5v-3a2.5 2.5 0 0 1 2.5-2.5z" />, front: <path className={FR} d="M15.5 3h3A2.5 2.5 0 0 1 21 5.5v3a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 13 8.5v-3A2.5 2.5 0 0 1 15.5 3zM5.5 13h3a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 1 8.5 21h-3A2.5 2.5 0 0 1 3 18.5v-3A2.5 2.5 0 0 1 5.5 13z" /> },
  recurring: { tone: 'green', back: <path className={BK} d="M3.5 12a8.5 8.5 0 0 1 14.6-5.9L20 4v6.5h-6.5l2.4-2.4A5.5 5.5 0 0 0 6.5 12z" />, front: <path className={FR} d="M20.5 12a8.5 8.5 0 0 1-14.6 5.9L4 20v-6.5h6.5l-2.4 2.4A5.5 5.5 0 0 0 17.5 12z" /> },
  debts: { tone: 'red', back: <path className={BK} d="M3 7.5a1.5 1.5 0 0 1 1.5-1.5H15V3l5 4.5-5 4.5V9H4.5A1.5 1.5 0 0 1 3 7.5z" />, front: <path className={FR} d="M21 16.5a1.5 1.5 0 0 1-1.5 1.5H9v3l-5-4.5 5-4.5v3h10.5a1.5 1.5 0 0 1 1.5 1.5z" /> },
  converter: { tone: 'teal', back: <circle className={BK} cx="9" cy="9" r="6.2" />, front: <circle className={FR} cx="15" cy="15" r="6.2" /> },
  export: { tone: 'slate', back: <path className={BK} d="M3 14h5l1.5 2.5h5L16 14h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />, front: <path className={FR} d="M10.5 2.5h3v6h3L12 13 7.5 8.5h3z" /> },
  import: { tone: 'slate', back: <path className={BK} d="M3 14h5l1.5 2.5h5L16 14h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />, front: <path className={FR} d="M10.5 13h3V7h3L12 2.5 7.5 7h3z" /> },
  digests: { tone: 'green', back: <path className={BK} d="M5.1 11h1.3A1.6 1.6 0 0 1 8 12.6v6.3a1.6 1.6 0 0 1-1.6 1.6H5.1a1.6 1.6 0 0 1-1.6-1.6v-6.3A1.6 1.6 0 0 1 5.1 11zM17.6 8h1.3a1.6 1.6 0 0 1 1.6 1.6v9.3a1.6 1.6 0 0 1-1.6 1.6h-1.3a1.6 1.6 0 0 1-1.6-1.6V9.6A1.6 1.6 0 0 1 17.6 8z" />, front: <rect className={FR} x="9.75" y="3.5" width="4.5" height="17" rx="1.6" /> },
  family: { tone: 'amber', back: <path className={BK} d="M3 11l9-7.5 9 7.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z" />, front: <path className={FR} d="M9 21v-5.5a3 3 0 0 1 6 0V21z" /> },
  pair: { tone: 'pink', back: <path className={BK} d="M2 12a6 6 0 1 1 12 0 6 6 0 0 1-12 0z" />, front: <path className={FR} d="M10 12a6 6 0 1 1 12 0 6 6 0 0 1-12 0z" /> },
  flat: { tone: 'blue', back: <path className={BK} d="M3.5 4.5A1.5 1.5 0 0 1 5 3h8a1.5 1.5 0 0 1 1.5 1.5V21h-11z" />, front: <path className={FR} d="M11.5 10A1.5 1.5 0 0 1 13 8.5h6a1.5 1.5 0 0 1 1.5 1.5v11h-9z" /> },
  trip: { tone: 'teal', back: <path className={BK} d="M2.5 12a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />, front: <path className={FR} d="M8.2 12c0-5 1.9-8.6 3.8-8.6s3.8 3.6 3.8 8.6-1.9 8.6-3.8 8.6S8.2 17 8.2 12z" /> },
  office: { tone: 'violet', back: <path className={BK} d="M8 7V5.5A2.5 2.5 0 0 1 10.5 3h3A2.5 2.5 0 0 1 16 5.5V7h-2V5.5a.5.5 0 0 0-.5-.5h-3a.5.5 0 0 0-.5.5V7z" />, front: <path className={FR} d="M2.5 9A2 2 0 0 1 4.5 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" /> },
  custom: { tone: 'green', back: <path className={BK} d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19z" />, front: <path className={FR} d="M11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z" /> },
  language: { tone: 'blue', back: <circle className={BK} cx="12" cy="12" r="8.8" />, front: <ellipse className={FR} cx="12" cy="12" rx="3.6" ry="8.8" /> },
  currency: { tone: 'amber', back: <circle className={BK} cx="12" cy="12" r="8.8" />, front: <circle className={FR} cx="12" cy="12" r="5" /> },
  theme: { tone: 'violet', back: <circle className={BK} cx="12" cy="12" r="8.8" />, front: <path className={FR} d="M12 3.2a8.8 8.8 0 0 1 0 17.6z" /> },
  clock: { tone: 'teal', back: <circle className={BK} cx="12" cy="12" r="8.8" />, front: <path className={FR} d="M11 6.5h2v5l3.4 2-1 1.7-4.4-2.6z" /> },
  calendar: { tone: 'red', back: <rect className={BK} x="3" y="4.5" width="18" height="16.5" rx="3.5" />, front: <rect className={FR} x="6.5" y="10" width="11" height="7.5" rx="1.6" /> },
  wallet: { tone: 'green', back: <rect className={BK} x="2.5" y="5.5" width="19" height="14" rx="3.5" />, front: <rect className={FR} x="12.5" y="10" width="9" height="5" rx="2.5" /> },
  chat: { tone: 'violet', back: <path className={BK} d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" />, front: <path className={FR} d="M8 7.5h8a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2zM8 11h5a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2z" /> },
  help: { tone: 'violet', back: <circle className={BK} cx="12" cy="12" r="8.8" />, front: <path className={FR} d="M9.6 9.4a2.4 2.4 0 1 1 3.3 2.2c-.6.3-.9.8-.9 1.5v.4h-1.6v-.6c0-1.2.6-2 1.6-2.6a.8.8 0 1 0-1.2-.9zM11.2 15.4h1.6V17h-1.6z" /> },
  device: { tone: 'blue', back: <rect className={BK} x="6" y="2.5" width="12" height="19" rx="3" />, front: <rect className={FR} x="8" y="5" width="8" height="12" rx="1.5" /> },
}

const EMOJI_KINDS: Record<string, GlassKind> = {
  '🛒': 'food', '🍎': 'food', '🥦': 'food', '🥖': 'food', '🧺': 'food',
  '☕': 'cafe', '🍔': 'cafe', '🍕': 'cafe', '🍽️': 'cafe', '🍽': 'cafe', '🍜': 'cafe',
  '🚕': 'car', '🚗': 'car', '🚌': 'car', '🚇': 'car', '⛽': 'car',
  '💊': 'health', '🏥': 'health', '❤️': 'health', '🩺': 'health',
  '🏠': 'home', '🏡': 'home', '🛋️': 'home', '💡': 'home',
  '🎬': 'fun', '🎮': 'fun', '🎉': 'fun', '🎭': 'fun', '🎟️': 'fun',
  '💰': 'pay', '💵': 'pay', '💸': 'pay', '🪙': 'pay',
  '🎁': 'gift', '👶': 'kids', '🧸': 'kids', '✈️': 'plane', '💼': 'work', '📱': 'phone', '📌': 'other', '📦': 'other', '❔': 'other',
}

const FALLBACK_TONES = ['green', 'blue', 'amber', 'violet', 'pink', 'teal']

const toneOf = (text: string): string => FALLBACK_TONES[[...text].reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0) % FALLBACK_TONES.length]

const glassKindOfEmoji = (emoji: string | null | undefined): GlassKind | null => (emoji ? EMOJI_KINDS[emoji.trim()] ?? null : null)

export function GlassIcon({ kind, emoji, size = 'md', className = '' }: { kind?: GlassKind | null; emoji?: string | null; size?: GlassIconSize; className?: string }) {
  const resolved = kind ?? glassKindOfEmoji(emoji)
  const shape = resolved ? SHAPES[resolved] : null
  const tone = shape?.tone ?? toneOf(emoji ?? '')
  return (
    <span className={cn(GLASS_ICON, GLASS_ICON_SIZES[size], className)} data-slot="glass-icon" style={{ '--t': `var(--tone-${tone})` } as CSSProperties} aria-hidden="true">
      {shape
        ? <svg viewBox="0 0 24 24">{shape.back}{shape.front}</svg>
        : <span className="text-[1.25rem] leading-none">{emoji}</span>}
    </span>
  )
}
