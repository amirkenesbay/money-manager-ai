import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { formatDate } from '../format'
import { strings } from '../strings'
import { AI_REQUESTS_PER_DAY_PAID, me } from '../test/fixtures'
import { PremiumScreen } from './PremiumScreen'

const LANGUAGE = 'ru'
const base = me()
const withSubscription = (changes: Partial<typeof base.subscription>) => me({ subscription: { ...base.subscription, ...changes } })

describe('PremiumScreen', () => {
  it('offers to subscribe and tells how many AI requests a day Premium gives', () => {
    render(<PremiumScreen me={base} onBack={vi.fn()} />)

    expect(screen.getByText(strings.premiumTagline)).toBeInTheDocument()
    expect(screen.getByText(strings.premiumAiPerDay(AI_REQUESTS_PER_DAY_PAID))).toBeInTheDocument()
    expect(screen.getByText(strings.tributeNote)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.subscribePremium })).toBeInTheDocument()
  })

  it('shows until when a paid premium works and offers to extend it', () => {
    const expiresAt = '2027-11-07T10:00:00Z'
    render(<PremiumScreen me={withSubscription({ tier: 'PAID', expiresAt })} onBack={vi.fn()} />)

    expect(screen.getByText(strings.premiumActiveBody(formatDate(expiresAt, LANGUAGE)))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.extendPremium })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.subscribePremium })).not.toBeInTheDocument()
  })

  it('calls a whitelisted premium forever and shows no button', () => {
    render(<PremiumScreen me={withSubscription({ tier: 'PAID', expiresAt: null })} onBack={vi.fn()} />)

    expect(screen.getByText(strings.premiumForeverBody)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.extendPremium })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.subscribePremium })).not.toBeInTheDocument()
  })
})
