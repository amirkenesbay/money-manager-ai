import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchBalance } from '../dashboard/dashboardApi'
import { balance, group } from '../test/fixtures'
import { BalanceSheet } from './BalanceSheet'

vi.mock('../dashboard/dashboardApi', () => ({ fetchBalance: vi.fn() }))
vi.mock('../groups/groupsApi', () => ({ setInitialBalance: vi.fn() }))

const renderSheet = () => render(<BalanceSheet group={group()} onSaved={vi.fn()} onClose={vi.fn()} />)

describe('BalanceSheet', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('opens with the current balance', async () => {
    vi.mocked(fetchBalance).mockResolvedValue(balance({ total: '5000' }))
    renderSheet()

    expect(await screen.findByRole('textbox')).toHaveValue('5 000')
  })

  it('opens empty without an error when the balance is negative', async () => {
    vi.mocked(fetchBalance).mockResolvedValue(balance({ total: '-31900' }))
    renderSheet()

    expect(await screen.findByRole('textbox')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
