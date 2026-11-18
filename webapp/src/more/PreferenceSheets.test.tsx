import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateMe } from '../me/meApi'
import { strings } from '../strings'
import { me } from '../test/fixtures'
import { applyTheme, applyThemePreference, followThemePreference, resolveTheme, THEME_ATTRIBUTE } from '../theme/theme'
import { ThemeSheet } from './ThemeSheet'
import { TimezoneSheet } from './TimezoneSheet'

vi.mock('../me/meApi', () => ({ updateMe: vi.fn() }))

const TASHKENT = 'Asia/Tashkent'

describe('preference sheets', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    followThemePreference(() => applyTheme(resolveTheme('light')))
  })

  afterEach(() => applyThemePreference('SYSTEM'))

  it('switches to the dark theme at once and remembers it', async () => {
    const onChanged = vi.fn()
    vi.mocked(updateMe).mockResolvedValue(me({ theme: 'DARK' }))
    render(<ThemeSheet me={me()} onChanged={onChanged} onFailed={vi.fn()} onClose={vi.fn()} />)

    await userEvent.click(screen.getByRole('radio', { name: new RegExp(strings.themeDark) }))

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark')
    expect(updateMe).toHaveBeenCalledWith({ theme: 'DARK' })
    await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
  })

  it('keeps a time zone picked by hand', async () => {
    vi.mocked(updateMe).mockResolvedValue(me({ timezone: TASHKENT, timezoneAuto: false }))
    render(<TimezoneSheet me={me({ timezone: 'Asia/Almaty', timezoneAuto: false })} onChanged={vi.fn()} onFailed={vi.fn()} onClose={vi.fn()} />)

    await userEvent.click(screen.getByRole('radio', { name: new RegExp(strings.timezoneCities[TASHKENT]) }))

    expect(updateMe).toHaveBeenCalledWith({ timezone: TASHKENT, timezoneAuto: false })
  })

  it('hides the list while the zone follows the phone', () => {
    render(<TimezoneSheet me={me({ timezoneAuto: true })} onChanged={vi.fn()} onFailed={vi.fn()} onClose={vi.fn()} />)

    expect(screen.getByRole('switch', { name: strings.timezoneAuto })).toHaveAttribute('aria-checked', 'true')
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })
})
