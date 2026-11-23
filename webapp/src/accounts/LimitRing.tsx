import type { ReactNode } from 'react'
import type { BudgetTone } from '../budgets/budgetTone'
import { ProgressRing } from '../ui/ProgressRing'
import type { AccountLimit } from './accountLimit'

const LIMIT_RING_SIZE = 50
export const LIMIT_RING_BADGE_SIZE = 34
const ROW_RING_SIZE = 48
const ROW_RING_OVERLAP = '-m-1'
const LIMIT_RING_STROKE = 3

const PLAIN_STROKES: Record<BudgetTone, string> = { ok: 'stroke-accent', near: 'stroke-warning', over: 'stroke-negative' }
const CARD_STROKES: Record<BudgetTone, string> = { ok: 'stroke-white', near: 'stroke-[#ffd89a]', over: 'stroke-[#ffb4ab]' }
const PLAIN_TRACK = 'stroke-(--tint)'
const CARD_TRACK = 'stroke-white/30'

export function RowLimitRing({ limit, children }: { limit: AccountLimit; children: ReactNode }) {
  return <LimitRing limit={limit} size={ROW_RING_SIZE} className={ROW_RING_OVERLAP}>{children}</LimitRing>
}

export function LimitRing({ limit, onCard = false, size = LIMIT_RING_SIZE, stroke = LIMIT_RING_STROKE, className, children }: { limit: AccountLimit; onCard?: boolean; size?: number; stroke?: number; className?: string; children: ReactNode }) {
  return (
    <ProgressRing share={limit.share} size={size} stroke={stroke} strokeClassName={(onCard ? CARD_STROKES : PLAIN_STROKES)[limit.tone]} trackClassName={onCard ? CARD_TRACK : PLAIN_TRACK} className={className}>
      {children}
    </ProgressRing>
  )
}
