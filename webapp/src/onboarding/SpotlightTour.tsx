import { useEffect, useRef, useState } from 'react'
import { driver } from 'driver.js'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { prefersLessMotion } from '../ui/motion'
import { createLiquidLens } from './liquidLens'
import { type TourTarget, tourTargetSelector } from './tourTarget'
import { cn } from '../ui/cn'
import { LINK_BUTTON } from '../ui/styles'
import './tour.css'

const SKIP_BUTTON = cn(LINK_BUTTON, 'rounded-pill text-muted')

export interface TourStep {
  target: TourTarget
  title: string
  body: string
}

const HOLE_PADDING = 6
const HOLE_RADIUS = 16
const READY_TIMEOUT_MS = 3000
const LOADING_SELECTOR = '[aria-busy="true"]'
const HIDDEN_SELECTOR = '[hidden]'
const OVERLAY_COLOR = '#000'
const HIDDEN_OVERLAY = 0
const POPOVER_CLASS = 'tour-card'
const PREFERRED_SIDE = 'bottom'

const shown = (element: HTMLElement | null): element is HTMLElement => element !== null && element.closest(HIDDEN_SELECTOR) === null

const targetOf = (step: TourStep): HTMLElement | null => {
  const element = document.querySelector<HTMLElement>(tourTargetSelector(step.target))
  return shown(element) ? element : null
}

function useAvailableSteps(steps: TourStep[]): TourStep[] | null {
  const [available, setAvailable] = useState<TourStep[] | null>(null)
  useEffect(() => {
    const startedAt = performance.now()
    let frame = 0
    const settle = () => {
      const settled = targetOf(steps[0]) !== null && document.querySelector(LOADING_SELECTOR) === null
      if (settled || performance.now() - startedAt > READY_TIMEOUT_MS) {
        setAvailable(steps.filter((step) => targetOf(step) !== null))
        return
      }
      frame = requestAnimationFrame(settle)
    }
    frame = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(frame)
  }, [steps])
  return available
}

function skipButton(label: string, onSkip: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = SKIP_BUTTON
  button.textContent = label
  button.addEventListener('click', onSkip)
  return button
}

export function SpotlightTour({ steps, finishLabel, laterLabel, onFinish }: {
  steps: TourStep[]
  finishLabel: string
  laterLabel?: string
  onFinish: (completed: boolean) => void
}) {
  const present = useAvailableSteps(steps)
  const finish = useRef(onFinish)

  useEffect(() => {
    finish.current = onFinish
  })

  useEffect(() => {
    if (!present) return undefined
    if (present.length === 0) {
      finish.current(false)
      return undefined
    }
    let ended = false
    let frame = 0
    let shownIndex = -1
    const last = present.length - 1
    const lens = createLiquidLens()
    const stop = () => {
      cancelAnimationFrame(frame)
      lens.remove()
      tour.destroy()
    }
    const end = (completed: boolean) => {
      if (ended) return
      ended = true
      stop()
      finish.current(completed)
    }
    const tour = driver({
      steps: present.map((step) => ({ element: tourTargetSelector(step.target), popover: { title: step.title, description: step.body, side: PREFERRED_SIDE } })),
      animate: !prefersLessMotion(),
      smoothScroll: !prefersLessMotion(),
      showButtons: ['next'],
      showProgress: present.length > 1,
      nextBtnText: strings.welcomeNext,
      doneBtnText: finishLabel,
      popoverClass: POPOVER_CLASS,
      stagePadding: HOLE_PADDING,
      stageRadius: HOLE_RADIUS,
      overlayColor: OVERLAY_COLOR,
      overlayOpacity: HIDDEN_OVERLAY,
      onPopoverRender: (popover, { driver: active }) => {
        const index = active.getActiveIndex() ?? 0
        popover.progress.textContent = strings.welcomeStep(index + 1, present.length)
        popover.wrapper.insertBefore(popover.progress, popover.title)
        const skipLabel = index === last ? laterLabel : strings.welcomeSkip
        if (skipLabel) popover.footer.prepend(skipButton(skipLabel, () => end(false)))
        if (index !== shownIndex) lens.kick(popover.wrapper)
        shownIndex = index
      },
      onNextClick: (_element, _step, { driver: active }) => {
        selectionTick()
        if (active.isLastStep()) end(true)
        else active.moveNext()
      },
      onDestroyStarted: () => end(false),
    })
    const follow = () => {
      if (lens.follow(tour.getActiveElement() ?? null, document.querySelector<HTMLElement>(`.${POPOVER_CLASS}`))) tour.refresh()
      frame = requestAnimationFrame(follow)
    }
    tour.drive()
    frame = requestAnimationFrame(follow)
    return () => {
      if (ended) return
      ended = true
      stop()
    }
  }, [present, finishLabel, laterLabel])

  return null
}
