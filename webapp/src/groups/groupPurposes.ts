import type { GlassKind } from '../ui/GlassIcon'

export const GROUP_PURPOSES = ['family', 'pair', 'flat', 'trip', 'work', 'custom'] as const

export type GroupPurpose = (typeof GROUP_PURPOSES)[number]

export const CUSTOM_PURPOSE: GroupPurpose = 'custom'

export const BLANK_PURPOSE_ICON: GlassKind = 'other'

export const PURPOSE_ICONS: Record<GroupPurpose, GlassKind> = {
  family: 'family',
  pair: 'pair',
  flat: 'flat',
  trip: 'trip',
  work: 'office',
  custom: 'custom',
}

export const purposeIcon = (purpose: GroupPurpose | null): GlassKind => (purpose ? PURPOSE_ICONS[purpose] : BLANK_PURPOSE_ICON)
