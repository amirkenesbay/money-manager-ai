import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { completeOnboarding, updateMe } from '../me/meApi'
import { applyLanguage, dictionaries, strings } from '../strings'
import { me } from '../test/fixtures'
import { SetupScreen } from './SetupScreen'

vi.mock('../me/meApi', () => ({ completeOnboarding: vi.fn(), updateMe: vi.fn() }))

const newcomer = (language = 'ru') => me({ language, languageSelected: false, onboardingCompleted: false, activeGroupId: null })
const finished = me({ activeGroupId: '6650a1b2c3d4e5f6a7b8c9d0' })

const pickCurrency = async (name: string) => userEvent.click(screen.getByRole('radio', { name: new RegExp(name) }))
const press = async (...keys: string[]) => {
  for (const key of keys) await userEvent.click(screen.getByRole('button', { name: key }))
}

describe('SetupScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(completeOnboarding).mockResolvedValue(finished)
    vi.mocked(updateMe).mockResolvedValue(finished)
  })

  afterEach(() => applyLanguage('ru'))

  it('switches the whole screen to the picked language at once', async () => {
    render(<SetupScreen me={newcomer()} languageOnly={false} onDone={vi.fn()} />)

    expect(screen.getByText(dictionaries.ru.setupLanguageQuestion)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: /English/ }))

    expect(screen.getByText(dictionaries.en.setupLanguageQuestion)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: dictionaries.en.setupNext })).toBeInTheDocument()
  })

  it('offers tenge to a Russian speaker and dollars to an English speaker', async () => {
    const { unmount } = render(<SetupScreen me={newcomer('ru')} languageOnly={false} onDone={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    expect(screen.getByRole('radio', { name: /KZT/ })).toBeChecked()
    unmount()

    render(<SetupScreen me={newcomer('en')} languageOnly={false} onDone={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: dictionaries.en.setupNext }))
    expect(screen.getByRole('radio', { name: /USD/ })).toBeChecked()
  })

  it('creates everything with the language, currency and total in one request', async () => {
    const onDone = vi.fn()
    render(<SetupScreen me={newcomer()} languageOnly={false} onDone={onDone} />)

    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    await pickCurrency('USD')
    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    await press('5', '000')
    await userEvent.click(screen.getByRole('button', { name: strings.done }))

    expect(completeOnboarding).toHaveBeenCalledWith({ language: 'ru', currency: 'USD', initialBalance: '5000' })
    expect(onDone).toHaveBeenCalledWith(finished)
  })

  it('lets the total be skipped', async () => {
    render(<SetupScreen me={newcomer()} languageOnly={false} onDone={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    await press('7')
    await userEvent.click(screen.getByRole('button', { name: strings.setupLater }))

    expect(completeOnboarding).toHaveBeenCalledWith({ language: 'ru', currency: 'KZT', initialBalance: undefined })
  })

  it('goes back to the previous step', async () => {
    render(<SetupScreen me={newcomer()} languageOnly={false} onDone={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: strings.setupNext }))
    await userEvent.click(screen.getByRole('button', { name: strings.setupBack }))

    expect(screen.getByText(strings.setupLanguageQuestion)).toBeInTheDocument()
  })

  it('asks only the language of a user who joined a group through an invite', async () => {
    const onDone = vi.fn()
    render(<SetupScreen me={newcomer('en')} languageOnly onDone={onDone} />)

    await userEvent.click(screen.getByRole('button', { name: dictionaries.en.done }))

    expect(updateMe).toHaveBeenCalledWith({ language: 'en' })
    expect(completeOnboarding).not.toHaveBeenCalled()
    expect(onDone).toHaveBeenCalledWith(finished)
  })
})
