import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { startRecording } from '../voice/recorder'
import { parseVoiceAmount } from '../voice/voiceApi'
import { VoiceAmountButton } from './VoiceAmountButton'

vi.mock('../voice/recorder', () => ({ startRecording: vi.fn(), microphoneErrorOf: () => 'unsupported' }))
vi.mock('../voice/voiceApi', () => ({ parseVoiceAmount: vi.fn() }))

const wav = new Blob(['RIFF'], { type: 'audio/wav' })

describe('VoiceAmountButton', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(startRecording).mockResolvedValue({ stop: () => ({ kind: 'audio', wav }), level: () => 0, cancel: vi.fn() })
  })

  it('puts the spoken amount into the field', async () => {
    vi.mocked(parseVoiceAmount).mockResolvedValue({ amount: '487600' })
    const onAmount = vi.fn()
    const user = userEvent.setup()
    render(<VoiceAmountButton groupId="g1" onAmount={onAmount} />)

    await user.click(screen.getByRole('button', { name: strings.accountVoiceAmount }))
    await user.click(await screen.findByRole('button', { name: strings.stopRecording }))

    await waitFor(() => expect(onAmount).toHaveBeenCalledWith('487600'))
  })

  it('says so when no amount was heard', async () => {
    vi.mocked(parseVoiceAmount).mockResolvedValue({ amount: null })
    const user = userEvent.setup()
    render(<VoiceAmountButton groupId="g1" onAmount={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: strings.accountVoiceAmount }))
    await user.click(await screen.findByRole('button', { name: strings.stopRecording }))

    expect(await screen.findByRole('alert')).toHaveTextContent(strings.accountVoiceNoAmount)
  })
})
