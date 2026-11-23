import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { sendFeedback } from './feedbackApi'
import { FeedbackSheet } from './FeedbackSheet'
import { MAX_PHOTOS, MAX_VIDEO_SECONDS } from './feedbackRules'
import { readVideoDuration } from './videoDuration'

vi.mock('./feedbackApi', () => ({ sendFeedback: vi.fn() }))
vi.mock('./videoDuration', () => ({ readVideoDuration: vi.fn() }))
vi.mock('../telegram/telegramEnv', () => ({ openExternalLink: vi.fn(), rawInitData: () => undefined }))

const TEXT = 'Голос не понял «тысяча двести»'
const SHORT_VIDEO_SECONDS = 12
const onClose = vi.fn()
const png = (name: string) => new File(['x'], name, { type: 'image/png' })
const mp4 = () => new File(['x'], 'clip.mp4', { type: 'video/mp4' })

const renderSheet = () => render(<FeedbackSheet onClose={onClose} />)
const attach = (...files: File[]) => userEvent.upload(screen.getByLabelText(strings.feedbackAttach), files)
const send = () => userEvent.click(screen.getByRole('button', { name: strings.feedbackSend }))

describe('FeedbackSheet', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })

  it('sends the chosen type and text, then thanks the user', async () => {
    vi.mocked(sendFeedback).mockResolvedValue(undefined)
    renderSheet()

    await userEvent.click(screen.getByRole('radio', { name: strings.feedbackTypes.BUG }))
    await userEvent.type(screen.getByRole('textbox', { name: strings.feedbackTextLabel }), TEXT)
    await send()

    expect(sendFeedback).toHaveBeenCalledWith('BUG', TEXT, [])
    expect(await screen.findByText(strings.feedbackThanks)).toBeInTheDocument()
  })

  it('does not send an empty feedback', async () => {
    renderSheet()

    await send()

    expect(await screen.findByText(strings.feedbackEmpty)).toBeInTheDocument()
    expect(sendFeedback).not.toHaveBeenCalled()
  })

  it('sends screenshots without text', async () => {
    vi.mocked(sendFeedback).mockResolvedValue(undefined)
    const shot = png('shot.png')
    renderSheet()

    await attach(shot)
    await send()

    expect(sendFeedback).toHaveBeenCalledWith('IDEA', '', [shot])
  })

  it('keeps at most three screenshots', async () => {
    renderSheet()

    await attach(...Array.from({ length: MAX_PHOTOS + 1 }, (_, index) => png(`${index}.png`)))

    expect(await screen.findByText(strings.feedbackProblems.tooMany)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: strings.feedbackRemoveFile })).toHaveLength(MAX_PHOTOS)
  })

  it('accepts a short video and refuses a long one', async () => {
    vi.mocked(readVideoDuration).mockResolvedValueOnce(MAX_VIDEO_SECONDS + 1).mockResolvedValueOnce(SHORT_VIDEO_SECONDS)
    renderSheet()

    await attach(mp4())
    expect(await screen.findByText(strings.feedbackProblems.tooLong)).toBeInTheDocument()

    await attach(mp4())
    await waitFor(() => expect(screen.getByRole('button', { name: strings.feedbackRemoveFile })).toBeInTheDocument())
    expect(screen.getByText('0:12')).toBeInTheDocument()
  })

  it('refuses files that are not images or videos', async () => {
    renderSheet()

    await userEvent.upload(screen.getByLabelText(strings.feedbackAttach), new File(['x'], 'note.txt', { type: 'text/plain' }), { applyAccept: false })

    expect(await screen.findByText(strings.feedbackProblems.unsupported)).toBeInTheDocument()
  })

  it('keeps the draft and shows the server message when sending fails', async () => {
    vi.mocked(sendFeedback).mockRejectedValue(new Error('offline'))
    renderSheet()

    await userEvent.type(screen.getByRole('textbox', { name: strings.feedbackTextLabel }), TEXT)
    await send()

    expect(await screen.findByText(strings.feedbackFailed)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: strings.feedbackTextLabel })).toHaveValue(TEXT)
  })
})
