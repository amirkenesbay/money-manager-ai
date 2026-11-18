import type { Currency, Operation } from '../api/types'
import { impactOf, impactText, shareOf } from './share'
import { cn } from '../ui/cn'

const IMPACT_TONE = { owed: 'text-accent', mine: 'text-warning', none: 'text-muted' } as const

export function ImpactNote({ operation, userId, currency, language }: { operation: Operation; userId: number; currency: Currency; language: string }) {
  const share = shareOf(operation)
  if (!share) return null
  const impact = impactOf(Number(operation.amount), share, userId)
  return <span className={cn('block text-right text-xs font-label', IMPACT_TONE[impact.kind])}>{impactText(impact, currency, language)}</span>
}
