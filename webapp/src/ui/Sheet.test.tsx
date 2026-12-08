import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { Sheet } from './Sheet'

const LABEL = 'Sheet label'
const CLOSE_FALLBACK_MS = 700

const renderSheet = () => {
  const onClose = vi.fn()
  render(<Sheet label={LABEL} onClose={onClose}><button type="button">Inside</button></Sheet>)
  return onClose
}

const stubReducedMotion = () => vi.stubGlobal('matchMedia', () => ({ matches: true }))

describe('Sheet', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens as a labelled modal dialog holding the content', () => {
    renderSheet()

    expect(screen.getByRole('dialog', { name: LABEL })).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Inside' })).toBeInTheDocument()
  })

  it('closes on Escape once the slide-out fallback fires', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onClose = renderSheet()

    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(CLOSE_FALLBACK_MS) })

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes on a scrim tap once the slide-out fallback fires', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onClose = renderSheet()

    await userEvent.click(screen.getByRole('button', { name: strings.cancel }))
    act(() => { vi.advanceTimersByTime(CLOSE_FALLBACK_MS) })

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes immediately under reduced motion', async () => {
    stubReducedMotion()
    const onClose = renderSheet()

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledOnce()
  })
})
