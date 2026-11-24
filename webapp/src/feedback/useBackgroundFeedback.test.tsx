import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../api/client'
import { strings } from '../strings'
import { IslandToaster } from '../ui/Toast'
import { sendFeedback } from './feedbackApi'
import { useBackgroundFeedback } from './useBackgroundFeedback'

vi.mock('./feedbackApi', () => ({ sendFeedback: vi.fn() }))
vi.mock('../telegram/telegramEnv', () => ({ openExternalLink: vi.fn(), rawInitData: () => undefined }))

const SERVER_MESSAGE = 'Слишком много отзывов за сутки'
const SEND_LABEL = 'send'
const payload = { type: 'BUG' as const, text: 'Не сохраняется', files: [] }

function Harness() {
  const sendInBackground = useBackgroundFeedback()
  return <button type="button" onClick={() => sendInBackground(payload)}>{SEND_LABEL}</button>
}

const start = async () => {
  render(<><Harness /><IslandToaster /></>)
  await userEvent.click(screen.getByRole('button', { name: SEND_LABEL }))
}

describe('useBackgroundFeedback', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    Element.prototype.setPointerCapture = vi.fn()
  })

  it('shows a pending toast, then confirms the delivery', async () => {
    let finish: () => void = () => undefined
    vi.mocked(sendFeedback).mockReturnValue(new Promise<void>((resolve) => { finish = resolve }))

    await start()
    expect(await screen.findByText(strings.feedbackSendingToast)).toBeInTheDocument()

    finish()
    expect(await screen.findByText(strings.feedbackSentToast)).toBeInTheDocument()
    expect(screen.queryByText(strings.feedbackSendingToast)).not.toBeInTheDocument()
    expect(sendFeedback).toHaveBeenCalledWith(payload.type, payload.text, payload.files)
  })

  it('shows the server message on failure and sends the same payload again on retry', async () => {
    vi.mocked(sendFeedback)
      .mockRejectedValueOnce(new ApiRequestError('limit', 429, { code: 'FEEDBACK_LIMIT_REACHED', message: SERVER_MESSAGE } as never))
      .mockResolvedValueOnce(undefined)

    await start()
    expect(await screen.findByText(SERVER_MESSAGE)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: strings.feedbackRetry }))

    expect((await screen.findAllByText(strings.feedbackSentToast)).length).toBeGreaterThan(0)
    expect(screen.queryByText(SERVER_MESSAGE)).not.toBeInTheDocument()
    expect(sendFeedback).toHaveBeenCalledTimes(2)
    expect(vi.mocked(sendFeedback).mock.calls[1]).toEqual([payload.type, payload.text, payload.files])
  })

  it('falls back to a plain message when the server gave none', async () => {
    vi.mocked(sendFeedback).mockRejectedValue(new Error('offline'))

    await start()

    expect(await screen.findByText(strings.feedbackFailed)).toBeInTheDocument()
  })
})
