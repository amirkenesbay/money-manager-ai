import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AccountsOverview } from '../api/types'
import { strings } from '../strings'
import { account } from '../test/fixtures'
import { AccountsOffer } from './AccountsOffer'

const overview = (overrides: Partial<AccountsOverview>): AccountsOverview => ({ accounts: [], total: '0', unassigned: '0', lastUsedAccountId: null, ...overrides })

const show = (value: AccountsOverview, onOpen = vi.fn()) => render(<AccountsOffer overview={value} currency="KZT" language="ru" onOpen={onOpen} />)

describe('AccountsOffer', () => {
  it('offers to spread money that is not on any account yet', async () => {
    const onOpen = vi.fn()
    show(overview({ total: '250000', unassigned: '250000' }), onOpen)

    expect(screen.getByText(strings.accountsUnassigned)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.accountsSpread }))
    expect(onOpen).toHaveBeenCalled()
  })

  it('invites to add the first account when there is nothing to spread', async () => {
    const onOpen = vi.fn()
    show(overview({}), onOpen)

    expect(screen.getByText(strings.accountsEmptyTitle)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.accountsAdd }))
    expect(onOpen).toHaveBeenCalled()
  })

  it('does not show the amount outside accounts when accounts hold more than the total', () => {
    show(overview({ accounts: [account()], total: '0', unassigned: '-100000' }))

    expect(screen.queryByText(strings.accountsUnassigned)).not.toBeInTheDocument()
    expect(screen.queryByText(strings.accountsEmptyTitle)).not.toBeInTheDocument()
  })

  it('treats a negative total without accounts as an empty start', () => {
    show(overview({ total: '-5000', unassigned: '-5000' }))

    expect(screen.getByText(strings.accountsEmptyTitle)).toBeInTheDocument()
    expect(screen.queryByText(strings.accountsUnassigned)).not.toBeInTheDocument()
  })
})
