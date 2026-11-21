import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAskSuggestions } from '../ask/askApi'
import { strings } from '../strings'
import { ComposeScreen } from './ComposeScreen'

vi.mock('../ask/askApi', () => ({ askQuestion: vi.fn(), fetchAskSuggestions: vi.fn() }))

const QUESTION = 'Сколько на кафе в этом месяце?'

const renderCompose = (overrides: Partial<Parameters<typeof ComposeScreen>[0]> = {}) => {
  const props = { groupId: 'group-1', initialText: '', onSend: vi.fn(), onAsk: vi.fn(), onRecord: vi.fn(), onCancel: vi.fn(), ...overrides }
  render(<ComposeScreen {...props} />)
  return props
}

describe('ComposeScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchAskSuggestions).mockResolvedValue({ questions: [], topics: [] })
  })

  it('shows the mic while empty and starts recording', async () => {
    const props = renderCompose()

    await userEvent.click(screen.getByRole('button', { name: strings.recordVoice }))

    expect(props.onRecord).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: strings.askTypeSend })).not.toBeInTheDocument()
  })

  it('swaps the mic for send and sends the trimmed text', async () => {
    const user = userEvent.setup()
    const props = renderCompose()

    await user.type(screen.getByRole('textbox', { name: strings.composerPlaceholder }), '  кофе 1500 {Enter}')

    expect(props.onSend).toHaveBeenCalledWith('кофе 1500')
    expect(screen.queryByRole('button', { name: strings.recordVoice })).not.toBeInTheDocument()
  })

  it('sends with the button too', async () => {
    const user = userEvent.setup()
    const props = renderCompose()

    await user.type(screen.getByRole('textbox', { name: strings.composerPlaceholder }), ' такси 800 ')
    await user.click(screen.getByRole('button', { name: strings.askTypeSend }))

    expect(props.onSend).toHaveBeenCalledWith('такси 800')
  })

  it('keeps a line break on Shift+Enter', async () => {
    const user = userEvent.setup()
    const props = renderCompose()

    await user.type(screen.getByRole('textbox', { name: strings.composerPlaceholder }), 'а{Shift>}{Enter}{/Shift}б')

    expect(props.onSend).not.toHaveBeenCalled()
  })

  it('goes back from the header', async () => {
    const props = renderCompose()

    await userEvent.click(screen.getByRole('button', { name: strings.back }))

    expect(props.onCancel).toHaveBeenCalledOnce()
  })

  it('fills the text from an example without sending and hides the chips', async () => {
    const props = renderCompose()

    await userEvent.click(screen.getByRole('button', { name: strings.voiceExamples[0] }))

    expect(screen.getByRole('textbox', { name: strings.composerPlaceholder })).toHaveValue(strings.voiceExamples[0].slice(1, -1))
    expect(props.onSend).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: strings.voiceExamples[1] })).not.toBeInTheDocument()
  })

  it('asks the tapped suggestion', async () => {
    vi.mocked(fetchAskSuggestions).mockResolvedValue({ questions: [QUESTION], topics: [{ topic: 'SUM', title: 'Сколько', questions: [QUESTION] }] })
    const props = renderCompose()

    await userEvent.click(await screen.findByRole('button', { name: QUESTION }))

    expect(props.onAsk).toHaveBeenCalledWith(QUESTION)
  })
})
