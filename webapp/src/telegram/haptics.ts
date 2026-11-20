import { closingBehavior, hapticFeedback } from '@tma.js/sdk-react'

type Outcome = 'success' | 'error' | 'warning'

export function notifyOutcome(outcome: Outcome): void {
  try {
    hapticFeedback.notificationOccurred.ifAvailable(outcome)
  } catch {
    return
  }
}

export function tapImpact(): void {
  try {
    hapticFeedback.impactOccurred.ifAvailable('light')
  } catch {
    return
  }
}

export function holdImpact(): void {
  try {
    hapticFeedback.impactOccurred.ifAvailable('medium')
  } catch {
    return
  }
}

export function selectionTick(): void {
  try {
    hapticFeedback.selectionChanged.ifAvailable()
  } catch {
    return
  }
}

export function confirmClosing(enabled: boolean): void {
  try {
    if (enabled) closingBehavior.enableConfirmation.ifAvailable()
    else closingBehavior.disableConfirmation.ifAvailable()
  } catch {
    return
  }
}

type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'

type HapticStep = { at: number } & (
  | { impact: ImpactStyle }
  | { notify: Outcome }
  | { select: true }
)

export const HAPTIC_PATTERNS = {
  coinDrop: [{ at: 0, impact: 'rigid' }, { at: 90, impact: 'light' }, { at: 160, impact: 'soft' }, { at: 210, impact: 'soft' }],
  liquidMerge: [{ at: 0, impact: 'soft' }, { at: 60, impact: 'soft' }, { at: 140, impact: 'medium' }],
  heartbeat: [{ at: 0, impact: 'medium' }, { at: 130, impact: 'light' }],
  riseUp: [{ at: 0, impact: 'light' }, { at: 60, impact: 'light' }, { at: 120, impact: 'medium' }, { at: 200, impact: 'heavy' }],
  celebration: [{ at: 0, notify: 'success' }, { at: 120, impact: 'light' }, { at: 180, impact: 'light' }, { at: 240, impact: 'light' }, { at: 320, impact: 'rigid' }],
  recordStart: [{ at: 0, impact: 'heavy' }, { at: 80, impact: 'soft' }],
  recordStop: [{ at: 0, impact: 'soft' }, { at: 70, impact: 'light' }],
  bubblePop: [{ at: 0, impact: 'rigid' }],
  sheetRise: [{ at: 0, impact: 'soft' }],
  answer: [{ at: 0, impact: 'soft' }, { at: 90, impact: 'light' }],
} as const satisfies Record<string, readonly HapticStep[]>

let pendingSteps: ReturnType<typeof setTimeout>[] = []

function fireStep(step: HapticStep): void {
  try {
    if ('impact' in step) hapticFeedback.impactOccurred.ifAvailable(step.impact)
    else if ('notify' in step) hapticFeedback.notificationOccurred.ifAvailable(step.notify)
    else hapticFeedback.selectionChanged.ifAvailable()
  } catch {
    return
  }
}

export function playHaptic(name: keyof typeof HAPTIC_PATTERNS): void {
  pendingSteps.forEach(clearTimeout)
  pendingSteps = []
  const steps: readonly HapticStep[] = HAPTIC_PATTERNS[name]
  steps.forEach((step) => {
    if (step.at === 0) fireStep(step)
    else pendingSteps.push(setTimeout(() => fireStep(step), step.at))
  })
}
