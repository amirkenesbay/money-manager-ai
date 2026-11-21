import type { Tab } from '../ui/tabs'
import { type LaunchScreen, launchCategoryId, launchScreen } from './launchScreen'
import type { Overlay } from './mainTypes'

const LAUNCH_TABS: Partial<Record<LaunchScreen, Tab>> = {
  reports: 'reports',
  operations: 'operations',
}

const LAUNCH_OVERLAYS: Partial<Record<LaunchScreen, Overlay>> = {
  ask: { kind: 'voice', start: { kind: 'compose' } },
  add: { kind: 'form', operation: null },
  categories: { kind: 'section', section: 'categories' },
  groups: { kind: 'section', section: 'groups' },
  debts: { kind: 'section', section: 'debts' },
  import: { kind: 'section', section: 'import' },
}

export function launchOverlay(): Overlay | null {
  const screen = launchScreen()
  const overlay = (screen && LAUNCH_OVERLAYS[screen]) ?? null
  const categoryId = launchCategoryId()
  return overlay?.kind === 'form' && categoryId ? { ...overlay, categoryId } : overlay
}

export function launchTab(): Tab {
  const screen = launchScreen()
  return (screen && LAUNCH_TABS[screen]) ?? 'home'
}
